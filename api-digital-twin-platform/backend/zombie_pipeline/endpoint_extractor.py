"""
Endpoint Extractor Module
==========================

Parses source code to extract:
    1. Defined API endpoints (route decorators, router registrations)
    2. Called API endpoints (HTTP client calls, fetch, axios, requests)

Supports multiple languages and frameworks:
    - Python: FastAPI, Flask, Django
    - JavaScript/TypeScript: Express, fetch, axios
    - Java: Spring Boot annotations

Architecture:
    Source files → regex-based parsing → DefinedEndpoint / CalledEndpoint lists
"""

import re
from dataclasses import dataclass, field
from typing import Optional

import structlog

logger = structlog.get_logger(__name__)


@dataclass
class DefinedEndpoint:
    """An API endpoint defined in source code (a route)."""
    path: str
    method: str
    file_path: str
    line_number: int
    framework: str = "unknown"
    has_auth: bool = False
    raw_match: str = ""


@dataclass
class CalledEndpoint:
    """An API endpoint being called from source code."""
    url: str
    method: str
    file_path: str
    line_number: int
    client_library: str = "unknown"


@dataclass
class ExtractionResult:
    """Result of endpoint extraction from an entire codebase."""
    defined: list[DefinedEndpoint] = field(default_factory=list)
    called: list[CalledEndpoint] = field(default_factory=list)
    test_files: list[str] = field(default_factory=list)
    test_endpoint_refs: list[str] = field(default_factory=list)


# -----------------------------------------------------------------------
# Test file detection
# -----------------------------------------------------------------------

_TEST_PATTERNS = re.compile(
    r"(^|/)test[s_/]|[._]test\.|[._]spec\.|__tests__|conftest\.py|pytest|unittest",
    re.IGNORECASE,
)


def is_test_file(file_path: str) -> bool:
    """Check if a file path looks like a test file."""
    return bool(_TEST_PATTERNS.search(file_path))


# -----------------------------------------------------------------------
# Defined endpoint patterns (routes / controllers)
# -----------------------------------------------------------------------

# Python: FastAPI / Flask decorators
# Matches: @app.get("/path"), @router.post("/path"), @app.route("/path", methods=["GET"])
_PY_ROUTE_DECORATOR = re.compile(
    r"""@\s*(?:app|router|api|blueprint|bp)\s*\.\s*"""
    r"""(get|post|put|patch|delete|head|options|route|api_route)\s*\(\s*"""
    r"""["']([^"']+)["']""",
    re.IGNORECASE,
)

# Python: Django path() / url() / re_path()
_PY_DJANGO_URL = re.compile(
    r"""(?:path|re_path|url)\s*\(\s*["']([^"']+)["']""",
    re.IGNORECASE,
)

# JavaScript/TypeScript: Express router.get("/path"), app.post("/path")
_JS_ROUTE = re.compile(
    r"""(?:app|router|server)\s*\.\s*"""
    r"""(get|post|put|patch|delete|all|use|head|options)\s*\(\s*"""
    r"""["'`]([^"'`]+)["'`]""",
    re.IGNORECASE,
)

# Java: Spring Boot annotations
_JAVA_MAPPING = re.compile(
    r"""@(Get|Post|Put|Patch|Delete|Request)Mapping\s*\(\s*"""
    r"""(?:value\s*=\s*)?["']([^"']+)["']""",
    re.IGNORECASE,
)

# Go: Gorilla/Chi/Gin-style routing
_GO_ROUTE = re.compile(
    r"""(?:r|router|mux|e|g|group)\s*\.\s*"""
    r"""(Get|Post|Put|Patch|Delete|Handle|HandleFunc)\s*\(\s*"""
    r"""["']([^"']+)["']""",
    re.IGNORECASE,
)


def _detect_auth_nearby(lines: list[str], line_idx: int, window: int = 5) -> bool:
    """Check if authentication-related keywords appear near a route definition."""
    auth_keywords = {
        "auth", "authenticate", "login_required", "permission",
        "jwt", "token", "bearer", "oauth", "security", "credentials",
        "depends", "dependency", "middleware", "guard", "protected",
        "requires_auth", "is_authenticated",
    }
    start = max(0, line_idx - window)
    end = min(len(lines), line_idx + window + 1)
    context = " ".join(lines[start:end]).lower()
    return any(kw in context for kw in auth_keywords)


def extract_defined_endpoints(
    file_path: str, content: str
) -> list[DefinedEndpoint]:
    """
    Extract all defined API endpoints from a single source file.

    Args:
        file_path: Path of the source file.
        content: File content string.

    Returns:
        List of DefinedEndpoint instances.
    """
    endpoints = []
    lines = content.splitlines()
    lower_path = file_path.lower()

    # Determine language/framework
    is_python = lower_path.endswith((".py",))
    is_js = lower_path.endswith((".js", ".jsx", ".ts", ".tsx"))
    is_java = lower_path.endswith((".java", ".kt"))
    is_go = lower_path.endswith((".go",))

    for line_idx, line in enumerate(lines):
        line_num = line_idx + 1

        # Python routes
        if is_python:
            for m in _PY_ROUTE_DECORATOR.finditer(line):
                method_raw = m.group(1).upper()
                method = method_raw if method_raw != "ROUTE" and method_raw != "API_ROUTE" else "GET"
                path = m.group(2)
                has_auth = _detect_auth_nearby(lines, line_idx)
                endpoints.append(DefinedEndpoint(
                    path=path, method=method, file_path=file_path,
                    line_number=line_num, framework="fastapi/flask",
                    has_auth=has_auth, raw_match=line.strip(),
                ))

            for m in _PY_DJANGO_URL.finditer(line):
                path = "/" + m.group(1).lstrip("/")
                has_auth = _detect_auth_nearby(lines, line_idx)
                endpoints.append(DefinedEndpoint(
                    path=path, method="GET", file_path=file_path,
                    line_number=line_num, framework="django",
                    has_auth=has_auth, raw_match=line.strip(),
                ))

        # JavaScript/TypeScript routes
        if is_js:
            for m in _JS_ROUTE.finditer(line):
                method = m.group(1).upper()
                if method in ("ALL", "USE"):
                    method = "GET"
                path = m.group(2)
                has_auth = _detect_auth_nearby(lines, line_idx)
                endpoints.append(DefinedEndpoint(
                    path=path, method=method, file_path=file_path,
                    line_number=line_num, framework="express",
                    has_auth=has_auth, raw_match=line.strip(),
                ))

        # Java/Kotlin Spring Boot
        if is_java:
            for m in _JAVA_MAPPING.finditer(line):
                method_raw = m.group(1).upper()
                method = method_raw if method_raw != "REQUEST" else "GET"
                path = m.group(2)
                has_auth = _detect_auth_nearby(lines, line_idx)
                endpoints.append(DefinedEndpoint(
                    path=path, method=method, file_path=file_path,
                    line_number=line_num, framework="spring",
                    has_auth=has_auth, raw_match=line.strip(),
                ))

        # Go routes
        if is_go:
            for m in _GO_ROUTE.finditer(line):
                method_raw = m.group(1).upper()
                if method_raw in ("HANDLE", "HANDLEFUNC"):
                    method_raw = "GET"
                path = m.group(2)
                has_auth = _detect_auth_nearby(lines, line_idx)
                endpoints.append(DefinedEndpoint(
                    path=path, method=method_raw, file_path=file_path,
                    line_number=line_num, framework="go-router",
                    has_auth=has_auth, raw_match=line.strip(),
                ))

    return endpoints


# -----------------------------------------------------------------------
# Called endpoint patterns (HTTP client calls)
# -----------------------------------------------------------------------

# Python: requests.get("url"), httpx.post("url"), aiohttp session calls
_PY_HTTP_CALL = re.compile(
    r"""(?:requests|httpx|http|session|client|aiohttp)\s*\.\s*"""
    r"""(get|post|put|patch|delete|head|options|request)\s*\(\s*"""
    r"""["']([^"']+)["']""",
    re.IGNORECASE,
)

# JavaScript: fetch("url"), axios.get("url"), $.ajax
_JS_FETCH = re.compile(
    r"""fetch\s*\(\s*["'`]([^"'`]+)["'`]""",
    re.IGNORECASE,
)

_JS_AXIOS = re.compile(
    r"""axios\s*\.\s*(get|post|put|patch|delete|head|options|request)\s*\(\s*"""
    r"""["'`]([^"'`]+)["'`]""",
    re.IGNORECASE,
)

# Java: RestTemplate, HttpClient
_JAVA_REST = re.compile(
    r"""(?:restTemplate|httpClient|webClient)\s*\.\s*"""
    r"""(get|post|put|patch|delete|exchange)\s*\(\s*"""
    r"""["']([^"']+)["']""",
    re.IGNORECASE,
)

# Generic URL-like string that looks like an API call
_GENERIC_API_URL = re.compile(
    r"""["'`](/api/[^"'`\s]{3,})["'`]""",
)


def extract_called_endpoints(
    file_path: str, content: str
) -> list[CalledEndpoint]:
    """
    Extract all API calls made within a source file.

    Args:
        file_path: Path of the source file.
        content: File content string.

    Returns:
        List of CalledEndpoint instances.
    """
    calls = []
    lines = content.splitlines()
    lower_path = file_path.lower()

    is_python = lower_path.endswith((".py",))
    is_js = lower_path.endswith((".js", ".jsx", ".ts", ".tsx"))
    is_java = lower_path.endswith((".java", ".kt"))

    for line_idx, line in enumerate(lines):
        line_num = line_idx + 1

        # Python HTTP calls
        if is_python:
            for m in _PY_HTTP_CALL.finditer(line):
                calls.append(CalledEndpoint(
                    url=m.group(2), method=m.group(1).upper(),
                    file_path=file_path, line_number=line_num,
                    client_library="requests/httpx",
                ))

        # JavaScript fetch / axios
        if is_js:
            for m in _JS_FETCH.finditer(line):
                calls.append(CalledEndpoint(
                    url=m.group(1), method="GET",
                    file_path=file_path, line_number=line_num,
                    client_library="fetch",
                ))
            for m in _JS_AXIOS.finditer(line):
                calls.append(CalledEndpoint(
                    url=m.group(2), method=m.group(1).upper(),
                    file_path=file_path, line_number=line_num,
                    client_library="axios",
                ))

        # Java HTTP calls
        if is_java:
            for m in _JAVA_REST.finditer(line):
                calls.append(CalledEndpoint(
                    url=m.group(2), method=m.group(1).upper(),
                    file_path=file_path, line_number=line_num,
                    client_library="rest-template",
                ))

        # Generic API URL patterns (catches remaining references)
        for m in _GENERIC_API_URL.finditer(line):
            url = m.group(1)
            # Skip if already captured by specific patterns
            if not any(c.url == url and c.line_number == line_num for c in calls):
                calls.append(CalledEndpoint(
                    url=url, method="UNKNOWN",
                    file_path=file_path, line_number=line_num,
                    client_library="reference",
                ))

    return calls


def extract_test_endpoint_references(
    file_path: str, content: str
) -> list[str]:
    """
    Extract API path references from test files.

    Returns a list of URL path strings found in test code.
    """
    refs = []
    path_pattern = re.compile(r"""["'`](/[a-zA-Z0-9_/{}.-]+)["'`]""")
    for line in content.splitlines():
        for m in path_pattern.finditer(line):
            path = m.group(1)
            if len(path) > 3 and "/" in path[1:]:
                refs.append(path)
    return refs


def extract_all(
    files: dict[str, str],
) -> ExtractionResult:
    """
    Extract all defined and called endpoints from a codebase.

    Args:
        files: Dict of {file_path: content}.

    Returns:
        ExtractionResult with defined, called, test_files, and test refs.
    """
    result = ExtractionResult()

    for file_path, content in files.items():
        if is_test_file(file_path):
            result.test_files.append(file_path)
            result.test_endpoint_refs.extend(
                extract_test_endpoint_references(file_path, content)
            )
            # Also extract calls from test files
            result.called.extend(extract_called_endpoints(file_path, content))
        else:
            result.defined.extend(extract_defined_endpoints(file_path, content))
            result.called.extend(extract_called_endpoints(file_path, content))

    logger.info(
        "extraction_complete",
        defined=len(result.defined),
        called=len(result.called),
        test_files=len(result.test_files),
        test_refs=len(result.test_endpoint_refs),
    )
    return result
