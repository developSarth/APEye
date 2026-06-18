"""
GitHub Fetcher Module
======================

Fetches repository file trees and source code via the GitHub REST API.
Reuses patterns from repo_analyzer.py — URL parsing, file decoding,
and API header management.

Architecture:
    Input(owner, repo, branch) → GitHub REST API → file tree + decoded sources
"""

import asyncio
import base64
import random
import re
from datetime import datetime, timezone
from typing import Optional

import httpx
import structlog

from config import get_settings

logger = structlog.get_logger(__name__)
settings = get_settings()

GITHUB_API = "https://api.github.com"

# File extensions we consider as source code
SOURCE_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx", ".java", ".kt", ".go",
    ".rb", ".rs", ".cs", ".php", ".scala", ".swift",
    ".yaml", ".yml", ".json", ".toml", ".xml",
}

# Max file size to fetch (skip very large files)
MAX_FILE_SIZE_BYTES = 500_000  # 500 KB

# Retry config
MAX_RETRIES = 3
BASE_DELAY = 1.0  # seconds


def parse_repo_url(url: str) -> tuple[str, str]:
    """
    Extract owner and repo name from a GitHub URL.

    Supports:
        https://github.com/owner/repo
        https://github.com/owner/repo.git
        github.com/owner/repo
        owner/repo
    """
    url = url.strip().rstrip("/")
    if url.endswith(".git"):
        url = url[:-4]
    match = re.match(r"(?:https?://)?(?:www\.)?github\.com/([^/]+)/([^/]+)", url)
    if match:
        return match.group(1), match.group(2)
    parts = url.split("/")
    if len(parts) == 2 and all(parts):
        return parts[0], parts[1]
    raise ValueError(f"Invalid GitHub repository URL: {url}")


def _get_headers() -> dict:
    """Build GitHub API request headers with optional auth token."""
    token = settings.integrations.GITHUB_TOKEN
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _is_source_file(path: str) -> bool:
    """Check if a file path has a recognized source code extension."""
    lower = path.lower()
    return any(lower.endswith(ext) for ext in SOURCE_EXTENSIONS)


async def _retry_on_rate_limit(
    client: httpx.AsyncClient,
    method: str,
    url: str,
    headers: dict,
    params: dict | None = None,
    max_retries: int = MAX_RETRIES,
) -> httpx.Response | None:
    """
    Make a GitHub API request with exponential backoff on rate limits.

    Respects Retry-After / X-RateLimit-Reset headers when available.
    Uses exponential backoff with jitter as fallback.
    Fails fast if the rate limit reset is too far in the future (>60s).
    """
    import time
    for attempt in range(max_retries + 1):
        try:
            resp = await client.request(method, url, headers=headers, params=params)

            if resp.status_code == 403 or resp.status_code == 429:
                # Check for secondary rate limit (Retry-After)
                retry_after = resp.headers.get("Retry-After")
                if retry_after:
                    delay = float(retry_after)
                else:
                    # Check for primary rate limit
                    remaining = resp.headers.get("X-RateLimit-Remaining")
                    if remaining == "0":
                        reset_time = int(resp.headers.get("X-RateLimit-Reset", 0))
                        now = int(time.time())
                        wait_seconds = reset_time - now
                        if wait_seconds > 60:
                            logger.error("rate_limit_exceeded_long_wait", wait_seconds=wait_seconds)
                            return resp # Fail fast
                        delay = max(float(wait_seconds), 1.0)
                    else:
                        delay = BASE_DELAY * (2 ** attempt) + random.uniform(0, 1)

                if attempt >= max_retries:
                    logger.warning("rate_limit_exhausted", url=url, attempts=attempt + 1)
                    return resp

                logger.debug("rate_limited_retrying", url=url, attempt=attempt + 1, delay=delay)
                await asyncio.sleep(delay)
                continue

            return resp

        except httpx.TimeoutException:
            if attempt >= max_retries:
                return None
            delay = BASE_DELAY * (2 ** attempt) + random.uniform(0, 0.5)
            await asyncio.sleep(delay)

    return None


async def fetch_default_branch(owner: str, repo: str) -> str:
    """
    Fetch the default branch name for a GitHub repository.

    Args:
        owner: Repository owner.
        repo: Repository name.

    Returns:
        Default branch name (e.g. 'main', 'master').
    """
    headers = _get_headers()
    url = f"{GITHUB_API}/repos/{owner}/{repo}"

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await _retry_on_rate_limit(client, "GET", url, headers)
            if resp and resp.status_code == 200:
                data = resp.json()
                branch = data.get("default_branch", "main")
                logger.info("default_branch_detected", owner=owner, repo=repo, branch=branch)
                return branch
    except Exception as e:
        logger.debug("default_branch_fetch_failed", error=str(e))

    return "main"  # Final fallback


async def fetch_repo_tree(
    owner: str, repo: str, branch: str = "main"
) -> list[dict]:
    """
    Fetch the complete repository file tree recursively.

    Args:
        owner: Repository owner.
        repo: Repository name.
        branch: Branch name (default: main).

    Returns:
        List of file entries: [{"path": str, "size": int}]
    """
    headers = _get_headers()
    url = f"{GITHUB_API}/repos/{owner}/{repo}/git/trees/{branch}"

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await _retry_on_rate_limit(client, "GET", url, headers, params={"recursive": "1"})

        if not resp or resp.status_code != 200:
            status = resp.status_code if resp else "Timeout"
            text = resp.text[:200] if resp else "No response"
            raise ValueError(
                f"Failed to fetch tree for {owner}/{repo}@{branch} "
                f"(HTTP {status}): {text}"
            )

        tree_data = resp.json()
        files = []
        for item in tree_data.get("tree", []):
            if item["type"] == "blob" and _is_source_file(item["path"]):
                size = item.get("size", 0)
                if size <= MAX_FILE_SIZE_BYTES:
                    files.append({"path": item["path"], "size": size})

        logger.info(
            "repo_tree_fetched",
            owner=owner,
            repo=repo,
            branch=branch,
            total_files=len(tree_data.get("tree", [])),
            source_files=len(files),
        )
        return files


async def fetch_file_contents(
    owner: str,
    repo: str,
    file_paths: list[str],
    max_concurrent: int = 10,
) -> dict[str, str]:
    """
    Fetch and decode source file contents from GitHub.

    Args:
        owner: Repository owner.
        repo: Repository name.
        file_paths: List of file paths to fetch.
        max_concurrent: Max concurrent API requests.

    Returns:
        Dict of {file_path: decoded_content}.
    """
    headers = _get_headers()
    results: dict[str, str] = {}
    semaphore = asyncio.Semaphore(max_concurrent)

    async def _fetch_one(client: httpx.AsyncClient, path: str):
        async with semaphore:
            try:
                resp = await _retry_on_rate_limit(
                    client, "GET",
                    f"{GITHUB_API}/repos/{owner}/{repo}/contents/{path}",
                    headers,
                )
                if resp and resp.status_code == 200:
                    data = resp.json()
                    if data.get("encoding") == "base64" and data.get("content"):
                        content = base64.b64decode(data["content"]).decode(
                            "utf-8", errors="replace"
                        )
                        results[path] = content
            except Exception as e:
                logger.debug("file_fetch_failed", path=path, error=str(e))

    async with httpx.AsyncClient(timeout=30.0) as client:
        tasks = [_fetch_one(client, p) for p in file_paths]
        await asyncio.gather(*tasks)

    logger.info(
        "file_contents_fetched",
        requested=len(file_paths),
        fetched=len(results),
    )
    return results


async def fetch_last_commit_date(
    owner: str, repo: str, file_path: str, client: Optional[httpx.AsyncClient] = None
) -> Optional[datetime]:
    """
    Fetch the date of the last commit that touched a specific file.

    Args:
        owner: Repository owner.
        repo: Repository name.
        file_path: Path to the file.
        client: Optional shared httpx.AsyncClient.

    Returns:
        datetime of last commit, or None if unavailable.
    """
    headers = _get_headers()
    url = f"{GITHUB_API}/repos/{owner}/{repo}/commits"

    async def _do_fetch(c: httpx.AsyncClient):
        resp = await _retry_on_rate_limit(
            c, "GET", url, headers,
            params={"path": file_path, "per_page": 1},
        )
        if resp and resp.status_code == 200:
            commits = resp.json()
            if commits:
                date_str = commits[0]["commit"]["author"]["date"]
                return datetime.fromisoformat(date_str.replace("Z", "+00:00"))
        return None

    try:
        if client:
            return await _do_fetch(client)
        else:
            async with httpx.AsyncClient(timeout=15.0) as c:
                return await _do_fetch(c)
    except Exception as e:
        logger.debug("commit_date_fetch_failed", file=file_path, error=str(e))

    return None


async def fetch_staleness_batch(
    owner: str,
    repo: str,
    file_paths: list[str],
    max_concurrent: int = 5,
) -> dict[str, int]:
    """
    Fetch staleness (days since last commit) for multiple files.

    Args:
        owner: Repository owner.
        repo: Repository name.
        file_paths: List of file paths.
        max_concurrent: Max concurrent requests.

    Returns:
        Dict of {file_path: days_since_last_commit}.
    """
    now = datetime.now(timezone.utc)
    staleness: dict[str, int] = {}
    semaphore = asyncio.Semaphore(max_concurrent)

    async def _fetch_one(client: httpx.AsyncClient, path: str):
        async with semaphore:
            last_date = await fetch_last_commit_date(owner, repo, path, client=client)
            if last_date:
                if last_date.tzinfo is None:
                    last_date = last_date.replace(tzinfo=timezone.utc)
                staleness[path] = (now - last_date).days
            else:
                staleness[path] = 365  # Unknown → assume stale

    async with httpx.AsyncClient(timeout=30.0) as client:
        await asyncio.gather(*[_fetch_one(client, p) for p in file_paths])

    logger.info("staleness_batch_fetched", files=len(file_paths), resolved=len(staleness))
    return staleness
