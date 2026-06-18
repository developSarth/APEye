"""
Zombie API Detection Pipeline — Orchestrator
===============================================

Chains all pipeline stages to perform end-to-end zombie API detection
on a GitHub repository:

    1. Fetch repository file tree (GitHub REST API)
    2. Fetch & decode source file contents
    3. Extract defined endpoints (route decorators)
    4. Extract called endpoints (HTTP client calls)
    5. Build directed call graph
    6. Detect zombie endpoints (in_degree == 0, unreferenced)
    7. Compute feature vectors (staleness, blast radius, auth, etc.)
    8. Score risk via ML model
    9. Generate ranked JSON output

Architecture:
    POST /api/v1/zombie/scan {repo_url, branch}
        → run_zombie_pipeline()
        → structured JSON for dashboard
"""

import json
import time
from datetime import datetime, timezone
from pathlib import Path

import structlog

from zombie_pipeline.github_fetcher import (
    parse_repo_url,
    fetch_default_branch,
    fetch_repo_tree,
    fetch_file_contents,
    fetch_staleness_batch,
)
from zombie_pipeline.endpoint_extractor import extract_all
from zombie_pipeline.graph_builder import build_call_graph
from zombie_pipeline.feature_engineer import compute_features
from zombie_pipeline.ml_risk_scorer import score_zombies

logger = structlog.get_logger(__name__)

# Persistent storage path for scan results
_RESULTS_FILE = Path(__file__).resolve().parent.parent / "zombie_scan_results.json"

# In-memory store for latest scan results
_scan_store: dict = {
    "status": "idle",  # idle | scanning | done | error
    "repo": None,
    "branch": None,
    "results": None,
    "error": None,
    "started_at": None,
    "completed_at": None,
}


async def run_zombie_pipeline(
    repo_url: str,
    branch: str | None = None,
) -> dict:
    """
    Execute the full zombie API detection pipeline.

    Args:
        repo_url: GitHub repository URL (owner/repo or full URL).
        branch: Git branch to analyze (default: repo's default branch).

    Returns:
        Structured results dict with zombie endpoints, scores, and graph summary.
    """
    global _scan_store

    start_time = time.time()
    owner, repo = parse_repo_url(repo_url)
    full_name = f"{owner}/{repo}"

    if not branch:
        branch = await fetch_default_branch(owner, repo)

    _scan_store = {
        "status": "scanning",
        "repo": full_name,
        "branch": branch,
        "results": None,
        "error": None,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "completed_at": None,
    }

    logger.info("zombie_pipeline_started", repo=full_name, branch=branch)

    try:
        # ─── Stage 1: Fetch file tree ────────────────────────────
        logger.info("stage_1_fetch_tree")
        file_tree = await fetch_repo_tree(owner, repo, branch)

        if not file_tree:
            raise ValueError(f"No source files found in {full_name}@{branch}")

        # ─── Stage 2: Fetch file contents ────────────────────────
        logger.info("stage_2_fetch_contents", files=len(file_tree))
        file_paths = [f["path"] for f in file_tree]
        file_contents = await fetch_file_contents(owner, repo, file_paths)

        if not file_contents:
            raise ValueError("Could not fetch any file contents")

        # ─── Stage 3 & 4: Extract endpoints ──────────────────────
        logger.info("stage_3_4_extract_endpoints", files=len(file_contents))
        extraction = extract_all(file_contents)

        # ─── Stage 5 & 6: Build graph & detect zombies ──────────
        logger.info("stage_5_6_build_graph",
                     defined=len(extraction.defined),
                     called=len(extraction.called))
        graph_result = build_call_graph(extraction.defined, extraction.called)

        # ─── Stage 7: Compute features ───────────────────────────
        logger.info("stage_7_features", zombies=len(graph_result.zombies))

        # Fetch staleness for zombie files only (to reduce API calls)
        zombie_files = list(set(z.file_path for z in graph_result.zombies))
        staleness_data = {}
        if zombie_files:
            staleness_data = await fetch_staleness_batch(
                owner, repo, zombie_files, max_concurrent=5
            )

        max_blast = max(
            (n.blast_radius for n in graph_result.nodes), default=1
        ) or 1

        features_list = compute_features(
            zombies=graph_result.zombies,
            staleness_data=staleness_data,
            test_refs=extraction.test_endpoint_refs,
            max_blast_radius=max_blast,
        )

        # ─── Stage 8: ML risk scoring ────────────────────────────
        logger.info("stage_8_scoring", count=len(features_list))
        scored = score_zombies(features_list)

        # Sort by risk score descending
        scored.sort(key=lambda f: f.risk_score, reverse=True)

        # ─── Stage 9: Generate output ────────────────────────────
        elapsed = round(time.time() - start_time, 2)

        # Build all-endpoints summary
        all_endpoints = []
        for node in graph_result.nodes:
            all_endpoints.append({
                "endpoint": node.display_id,
                "path": node.path,
                "method": node.method,
                "file_path": node.file_path,
                "line_number": node.line_number,
                "framework": node.framework,
                "in_degree": node.in_degree,
                "out_degree": node.out_degree,
                "blast_radius": node.blast_radius,
                "is_zombie": node.is_zombie,
                "has_auth": node.has_auth,
            })

        results = {
            "repo": full_name,
            "branch": branch,
            "scan_duration_seconds": elapsed,
            "total_endpoints_found": len(graph_result.nodes),
            "total_called_endpoints": graph_result.total_called,
            "zombie_count": len(scored),
            "test_files_found": len(extraction.test_files),
            "source_files_analyzed": len(file_contents),
            "graph_summary": {
                "nodes": len(graph_result.nodes),
                "edges": len(graph_result.edges),
            },
            "risk_distribution": _compute_risk_distribution(scored),
            "zombies": [f.to_dict() for f in scored],
            "all_endpoints": all_endpoints,
            "scanned_at": datetime.now(timezone.utc).isoformat(),
        }

        _scan_store = {
            "status": "done",
            "repo": full_name,
            "branch": branch,
            "results": results,
            "error": None,
            "started_at": _scan_store["started_at"],
            "completed_at": datetime.now(timezone.utc).isoformat(),
        }

        logger.info(
            "zombie_pipeline_complete",
            repo=full_name,
            duration=elapsed,
            endpoints=len(graph_result.nodes),
            zombies=len(scored),
        )

        # Persist results to disk
        _persist_results(results)

        return results

    except Exception as e:
        elapsed = round(time.time() - start_time, 2)
        logger.error("zombie_pipeline_failed", repo=full_name, error=str(e), duration=elapsed)
        _scan_store["status"] = "error"
        _scan_store["error"] = str(e)
        _scan_store["completed_at"] = datetime.now(timezone.utc).isoformat()
        raise


def _compute_risk_distribution(scored: list) -> dict:
    """Count endpoints by risk level."""
    dist = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0, "INFO": 0}
    for f in scored:
        level = f.risk_level
        if level in dist:
            dist[level] += 1
    return dist


def _persist_results(results: dict) -> None:
    """Save scan results to a JSON file so they survive server restarts."""
    try:
        _RESULTS_FILE.write_text(json.dumps(results, indent=2, default=str), encoding="utf-8")
        logger.info("results_persisted", path=str(_RESULTS_FILE))
    except Exception as e:
        logger.warning("results_persist_failed", error=str(e))


def _load_persisted_results() -> dict | None:
    """Load previously persisted scan results from disk."""
    try:
        if _RESULTS_FILE.exists():
            return json.loads(_RESULTS_FILE.read_text(encoding="utf-8"))
    except Exception as e:
        logger.debug("results_load_failed", error=str(e))
    return None


def get_scan_status() -> dict:
    """Return the current scan status."""
    return {
        "status": _scan_store["status"],
        "repo": _scan_store["repo"],
        "branch": _scan_store["branch"],
        "error": _scan_store["error"],
        "started_at": _scan_store["started_at"],
        "completed_at": _scan_store["completed_at"],
    }


def get_scan_results() -> dict | None:
    """Return the most recent scan results (memory first, then disk)."""
    results = _scan_store.get("results")
    if results:
        return results
    # Fallback: load from disk (survives server restarts)
    return _load_persisted_results()
