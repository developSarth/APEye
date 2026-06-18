"""
Repository Analyzer Service
============================

Analyzes GitHub repositories via the REST API to extract:
    - Metadata (name, description, stars, forks, language)
    - File tree / project structure
    - Languages breakdown (bytes per language)
    - Dependencies (from package.json, requirements.txt, etc.)
    - Key modules (routes, controllers, models, configs)
    - Recent activity (commits, contributors)

Uses httpx for async HTTP calls — no cloning required.

Architecture:
    POST /repo/analyze → RepoAnalyzer → GitHub REST API → structured results
"""

import re
import base64
from datetime import datetime, timezone
from typing import Optional

import httpx
import structlog

from config import get_settings

logger = structlog.get_logger(__name__)
settings = get_settings()

GITHUB_API = "https://api.github.com"

# In-memory store for the latest analysis
_analysis_store: dict = {
    "status": "idle",       # idle | analyzing | done | error
    "repo": None,
    "results": None,
    "error": None,
    "started_at": None,
    "completed_at": None,
}


def _parse_repo_url(url: str) -> tuple[str, str]:
    """
    Extract owner and repo name from a GitHub URL.

    Supports:
        https://github.com/owner/repo
        https://github.com/owner/repo.git
        github.com/owner/repo
        owner/repo
    """
    url = url.strip().rstrip("/")
    # Remove .git suffix
    if url.endswith(".git"):
        url = url[:-4]
    # Try URL pattern
    match = re.match(r"(?:https?://)?(?:www\.)?github\.com/([^/]+)/([^/]+)", url)
    if match:
        return match.group(1), match.group(2)
    # Try owner/repo pattern
    parts = url.split("/")
    if len(parts) == 2 and all(parts):
        return parts[0], parts[1]
    raise ValueError(f"Invalid GitHub repository URL: {url}")


def _classify_file(path: str) -> Optional[str]:
    """Classify a file into a category based on its path/name."""
    lower = path.lower()
    name = lower.split("/")[-1]

    # Dependency files
    dep_files = [
        "package.json", "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
        "requirements.txt", "setup.py", "pyproject.toml", "pipfile",
        "gemfile", "gemfile.lock", "composer.json",
        "pom.xml", "build.gradle", "go.mod", "go.sum",
        "cargo.toml", "pubspec.yaml",
    ]
    if name in dep_files:
        return "dependency"

    # Config files
    config_keywords = ["config", ".env", "docker", "nginx", "webpack", "vite", "tsconfig", "eslint", "prettier"]
    if any(kw in lower for kw in config_keywords):
        return "config"

    # Route/controller files
    route_keywords = ["route", "controller", "handler", "endpoint", "api", "view", "resolver"]
    if any(kw in lower for kw in route_keywords):
        return "route"

    # Model/schema files
    model_keywords = ["model", "schema", "entity", "migration", "seed"]
    if any(kw in lower for kw in model_keywords):
        return "model"

    # Test files
    if "test" in lower or "spec" in lower or "__test__" in lower:
        return "test"

    # Documentation
    if name in ("readme.md", "changelog.md", "contributing.md", "license"):
        return "docs"

    return None


async def _fetch_file_content(client: httpx.AsyncClient, headers: dict, owner: str, repo: str, path: str) -> Optional[str]:
    """Fetch raw file content from GitHub."""
    try:
        resp = await client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/contents/{path}",
            headers=headers,
        )
        if resp.status_code == 200:
            data = resp.json()
            if data.get("encoding") == "base64" and data.get("content"):
                return base64.b64decode(data["content"]).decode("utf-8", errors="replace")
    except Exception:
        pass
    return None


def _parse_dependencies(filename: str, content: str) -> list[str]:
    """Extract dependency names from common dependency files."""
    deps = []
    lower = filename.lower()
    try:
        if lower == "package.json":
            import json
            pkg = json.loads(content)
            deps.extend(pkg.get("dependencies", {}).keys())
            deps.extend(pkg.get("devDependencies", {}).keys())
        elif lower in ("requirements.txt", "requirements.in"):
            for line in content.splitlines():
                line = line.strip()
                if line and not line.startswith("#") and not line.startswith("-"):
                    name = re.split(r"[>=<!\[;]", line)[0].strip()
                    if name:
                        deps.append(name)
        elif lower == "go.mod":
            in_require = False
            for line in content.splitlines():
                line = line.strip()
                if line.startswith("require ("):
                    in_require = True
                    continue
                if in_require:
                    if line == ")":
                        in_require = False
                        continue
                    parts = line.split()
                    if parts:
                        deps.append(parts[0])
        elif lower == "pyproject.toml":
            in_deps = False
            for line in content.splitlines():
                if "dependencies" in line and "=" in line:
                    in_deps = True
                    continue
                if in_deps:
                    if line.strip().startswith("]") or (line.strip() and not line.startswith(" ") and not line.startswith("\t") and "=" in line):
                        in_deps = False
                        continue
                    match = re.match(r'\s*"([^">=<\[]+)', line)
                    if match:
                        deps.append(match.group(1).strip())
    except Exception:
        pass
    return deps


async def analyze_repository(repo_url: str) -> dict:
    """
    Perform full analysis of a GitHub repository.

    Steps:
        1. Parse the URL to extract owner/repo
        2. Fetch repo metadata
        3. Fetch the full file tree
        4. Fetch language breakdown
        5. Fetch and parse dependency files
        6. Fetch recent commits and contributors
        7. Identify key modules and project architecture

    Returns:
        Comprehensive analysis results dictionary
    """
    global _analysis_store

    owner, repo = _parse_repo_url(repo_url)
    full_name = f"{owner}/{repo}"

    _analysis_store = {
        "status": "analyzing",
        "repo": full_name,
        "results": None,
        "error": None,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "completed_at": None,
    }

    token = settings.integrations.GITHUB_TOKEN
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            # 1. Repo metadata
            resp = await client.get(f"{GITHUB_API}/repos/{full_name}", headers=headers)
            if resp.status_code != 200:
                raise ValueError(f"Repository not found or inaccessible: {full_name} (HTTP {resp.status_code})")
            repo_data = resp.json()

            repo_info = {
                "name": repo_data.get("name"),
                "full_name": repo_data.get("full_name"),
                "description": repo_data.get("description"),
                "primary_language": repo_data.get("language"),
                "stars": repo_data.get("stargazers_count", 0),
                "forks": repo_data.get("forks_count", 0),
                "open_issues": repo_data.get("open_issues_count", 0),
                "default_branch": repo_data.get("default_branch", "main"),
                "visibility": repo_data.get("visibility", "public"),
                "created_at": repo_data.get("created_at"),
                "last_push": repo_data.get("pushed_at"),
                "topics": repo_data.get("topics", []),
                "url": repo_data.get("html_url"),
                "size_kb": repo_data.get("size", 0),
            }

            branch = repo_info["default_branch"]

            # 2. File tree
            tree_resp = await client.get(
                f"{GITHUB_API}/repos/{full_name}/git/trees/{branch}",
                headers=headers,
                params={"recursive": "1"},
            )
            file_tree = []
            folders = set()
            classified = {"route": [], "model": [], "config": [], "test": [], "docs": [], "dependency": []}

            if tree_resp.status_code == 200:
                tree_data = tree_resp.json()
                for item in tree_data.get("tree", []):
                    if item["type"] == "blob":
                        path = item["path"]
                        file_tree.append({
                            "path": path,
                            "size": item.get("size", 0),
                        })
                        cat = _classify_file(path)
                        if cat and cat in classified:
                            classified[cat].append(path)
                        # Track folders
                        parts = path.split("/")
                        for i in range(1, len(parts)):
                            folders.add("/".join(parts[:i]))
                    elif item["type"] == "tree":
                        folders.add(item["path"])

            # 3. Languages
            lang_resp = await client.get(f"{GITHUB_API}/repos/{full_name}/languages", headers=headers)
            languages = {}
            if lang_resp.status_code == 200:
                languages = lang_resp.json()  # { "Python": 45000, "JavaScript": 12000, ... }

            total_bytes = sum(languages.values()) or 1
            language_breakdown = [
                {"name": lang, "bytes": count, "percentage": round(count / total_bytes * 100, 1)}
                for lang, count in sorted(languages.items(), key=lambda x: x[1], reverse=True)
            ]

            # 4. Dependencies
            all_deps = []
            dep_files_found = classified.get("dependency", [])
            for dep_path in dep_files_found[:5]:  # Limit to avoid rate-limiting
                content = await _fetch_file_content(client, headers, owner, repo, dep_path)
                if content:
                    parsed = _parse_dependencies(dep_path.split("/")[-1], content)
                    all_deps.append({
                        "file": dep_path,
                        "packages": parsed,
                    })

            # 5. Recent commits
            commits_resp = await client.get(
                f"{GITHUB_API}/repos/{full_name}/commits",
                headers=headers,
                params={"per_page": 10},
            )
            recent_commits = []
            if commits_resp.status_code == 200:
                for c in commits_resp.json():
                    recent_commits.append({
                        "sha": c["sha"][:8],
                        "message": c["commit"]["message"].split("\n")[0],
                        "author": c["commit"]["author"]["name"],
                        "date": c["commit"]["author"]["date"],
                    })

            # 6. Contributors
            contrib_resp = await client.get(
                f"{GITHUB_API}/repos/{full_name}/contributors",
                headers=headers,
                params={"per_page": 10},
            )
            contributors = []
            if contrib_resp.status_code == 200:
                for c in contrib_resp.json():
                    contributors.append({
                        "login": c["login"],
                        "contributions": c["contributions"],
                        "avatar_url": c["avatar_url"],
                    })

            # 7. Build project structure (top-level folders + counts)
            top_folders = {}
            for f in file_tree:
                top = f["path"].split("/")[0]
                top_folders[top] = top_folders.get(top, 0) + 1

            project_structure = [
                {"folder": folder, "file_count": count}
                for folder, count in sorted(top_folders.items(), key=lambda x: x[1], reverse=True)
            ]

            # 8. Analysis insights
            insights = []
            if language_breakdown:
                insights.append(f"Primary language is {language_breakdown[0]['name']} ({language_breakdown[0]['percentage']}% of codebase)")
            if len(file_tree) > 0:
                insights.append(f"Repository contains {len(file_tree)} files across {len(folders)} directories")
            if classified["route"]:
                insights.append(f"Found {len(classified['route'])} API route/controller files")
            if classified["model"]:
                insights.append(f"Found {len(classified['model'])} model/schema files")
            if classified["test"]:
                insights.append(f"Found {len(classified['test'])} test files")
            if not classified["test"]:
                insights.append("No test files detected — consider adding test coverage")
            if classified["config"]:
                insights.append(f"Found {len(classified['config'])} configuration files")
            total_deps = sum(len(d["packages"]) for d in all_deps)
            if total_deps:
                insights.append(f"Project has {total_deps} total dependencies across {len(all_deps)} manifest files")

            results = {
                "repo_info": repo_info,
                "language_breakdown": language_breakdown,
                "project_structure": project_structure,
                "file_count": len(file_tree),
                "folder_count": len(folders),
                "key_modules": {
                    "routes": classified["route"][:20],
                    "models": classified["model"][:20],
                    "configs": classified["config"][:20],
                    "tests": classified["test"][:20],
                    "docs": classified["docs"][:10],
                },
                "dependencies": all_deps,
                "recent_commits": recent_commits,
                "contributors": contributors,
                "insights": insights,
                "analyzed_at": datetime.now(timezone.utc).isoformat(),
            }

            _analysis_store = {
                "status": "done",
                "repo": full_name,
                "results": results,
                "error": None,
                "started_at": _analysis_store["started_at"],
                "completed_at": datetime.now(timezone.utc).isoformat(),
            }

            logger.info("repo_analysis_complete", repo=full_name, files=len(file_tree), languages=len(languages))
            return results

    except Exception as e:
        logger.error("repo_analysis_failed", repo=full_name, error=str(e))
        _analysis_store["status"] = "error"
        _analysis_store["error"] = str(e)
        raise


def get_analysis_status() -> dict:
    """Return current analysis status."""
    return {
        "status": _analysis_store["status"],
        "repo": _analysis_store["repo"],
        "error": _analysis_store["error"],
        "started_at": _analysis_store["started_at"],
        "completed_at": _analysis_store["completed_at"],
    }


def get_analysis_results() -> Optional[dict]:
    """Return the most recent analysis results."""
    return _analysis_store.get("results")
