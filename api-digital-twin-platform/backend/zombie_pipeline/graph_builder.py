"""
Graph Builder Module
=====================

Constructs a directed call graph from defined and called endpoints,
then identifies zombie endpoints (nodes with zero incoming edges
that are not referenced in any call).

Architecture:
    DefinedEndpoints + CalledEndpoints → networkx.DiGraph → zombie list

Uses networkx for graph construction and analysis.
"""

import re
from dataclasses import dataclass, field
from typing import Optional

import structlog

logger = structlog.get_logger(__name__)

try:
    import networkx as nx
except ImportError:
    nx = None
    logger.warning("networkx not installed — graph features disabled")

from zombie_pipeline.endpoint_extractor import DefinedEndpoint, CalledEndpoint


@dataclass
class EndpointNode:
    """Node in the API call graph."""
    id: str           # Unique: "METHOD /path [file:line]"
    display_id: str   # Human-readable: "METHOD /path"
    path: str
    method: str
    file_path: str
    line_number: int
    framework: str = "unknown"
    has_auth: bool = False
    in_degree: int = 0
    out_degree: int = 0
    blast_radius: int = 0
    is_zombie: bool = False


@dataclass
class GraphResult:
    """Result of graph construction and zombie detection."""
    nodes: list[EndpointNode] = field(default_factory=list)
    edges: list[tuple[str, str]] = field(default_factory=list)
    zombies: list[EndpointNode] = field(default_factory=list)
    total_defined: int = 0
    total_called: int = 0


def _normalize_path(path: str) -> str:
    """
    Normalize a URL path for fuzzy matching.

    Strips query params, collapses path parameters to {param},
    removes trailing slashes, forces lowercase.
    """
    # Strip query params and fragments
    path = path.split("?")[0].split("#")[0]
    # Remove trailing slash
    path = path.rstrip("/") or "/"
    # Normalize common parameter patterns:
    #   :id, <id>, {id}, <int:id> → {param}
    path = re.sub(r":[a-zA-Z_]\w*", "{param}", path)
    path = re.sub(r"<(?:\w+:)?[a-zA-Z_]\w*>", "{param}", path)
    path = re.sub(r"\{[a-zA-Z_]\w*\}", "{param}", path)
    return path.lower()


def _match_call_to_defined(
    call_url: str,
    defined_map: dict[str, list[EndpointNode]],
) -> Optional[str]:
    """
    Try to match a called URL to a defined endpoint.

    Returns the endpoint ID if matched, else None.
    """
    normalized = _normalize_path(call_url)

    # Direct match
    if normalized in defined_map:
        return defined_map[normalized][0].id

    # Try without leading version prefix (e.g. /api/v1/users → /users)
    stripped = re.sub(r"^/api/v\d+", "", normalized)
    if stripped and stripped in defined_map:
        return defined_map[stripped][0].id

    # Partial match: check if any defined path is a suffix/prefix
    for def_path, nodes in defined_map.items():
        if normalized.endswith(def_path) or def_path.endswith(normalized):
            return nodes[0].id
        # Check if paths share significant segments
        norm_parts = [p for p in normalized.split("/") if p and p != "{param}"]
        def_parts = [p for p in def_path.split("/") if p and p != "{param}"]
        if len(norm_parts) >= 2 and len(def_parts) >= 2:
            if norm_parts[-1] == def_parts[-1] and norm_parts[-2] == def_parts[-2]:
                return nodes[0].id

    return None


def build_call_graph(
    defined: list[DefinedEndpoint],
    called: list[CalledEndpoint],
) -> GraphResult:
    """
    Build a directed call graph and detect zombie endpoints.

    Args:
        defined: All defined API endpoints.
        called: All API calls found in the codebase.

    Returns:
        GraphResult with nodes, edges, and zombie list.
    """
    if nx is None:
        logger.error("networkx required for graph construction")
        # Fallback: treat all endpoints as potential zombies
        nodes = [
            EndpointNode(
                id=f"{ep.method} {ep.path} [{ep.file_path}:{ep.line_number}]",
                display_id=f"{ep.method} {ep.path}",
                path=ep.path, method=ep.method,
                file_path=ep.file_path, line_number=ep.line_number,
                framework=ep.framework, has_auth=ep.has_auth,
                is_zombie=True,
            )
            for ep in defined
        ]
        return GraphResult(
            nodes=nodes, zombies=nodes,
            total_defined=len(defined), total_called=len(called),
        )

    graph = nx.DiGraph()

    # Build node map: normalized_path → list of EndpointNode
    defined_map: dict[str, list[EndpointNode]] = {}
    all_nodes: dict[str, EndpointNode] = {}

    for ep in defined:
        display_id = f"{ep.method} {ep.path}"
        node_id = f"{ep.method} {ep.path} [{ep.file_path}:{ep.line_number}]"
        node = EndpointNode(
            id=node_id,
            display_id=display_id,
            path=ep.path,
            method=ep.method,
            file_path=ep.file_path,
            line_number=ep.line_number,
            framework=ep.framework,
            has_auth=ep.has_auth,
        )
        all_nodes[node_id] = node
        graph.add_node(node_id)

        norm = _normalize_path(ep.path)
        defined_map.setdefault(norm, []).append(node)

    # Build edges from calls
    edges = []
    called_paths = set()
    for call in called:
        called_paths.add(_normalize_path(call.url))
        target_id = _match_call_to_defined(call.url, defined_map)
        if target_id:
            caller_id = f"caller:{call.file_path}:{call.line_number}"
            if caller_id not in graph:
                graph.add_node(caller_id)
            graph.add_edge(caller_id, target_id)
            edges.append((caller_id, target_id))

    # Compute node metrics
    for node_id, node in all_nodes.items():
        node.in_degree = graph.in_degree(node_id)
        node.out_degree = graph.out_degree(node_id)

        # Blast radius: reachable downstream nodes
        try:
            descendants = nx.descendants(graph, node_id)
            node.blast_radius = len(descendants)
        except nx.NetworkXError:
            node.blast_radius = 0

    # Detect zombies: in_degree == 0 AND not referenced in any call
    zombies = []
    for node_id, node in all_nodes.items():
        norm_path = _normalize_path(node.path)
        is_called = node.in_degree > 0
        is_referenced = norm_path in called_paths

        if not is_called and not is_referenced:
            node.is_zombie = True
            zombies.append(node)

    result = GraphResult(
        nodes=list(all_nodes.values()),
        edges=edges,
        zombies=zombies,
        total_defined=len(defined),
        total_called=len(called),
    )

    logger.info(
        "graph_built",
        nodes=len(all_nodes),
        edges=len(edges),
        zombies=len(zombies),
    )
    return result
