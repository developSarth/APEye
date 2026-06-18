"""
Feature Engineer Module
========================

Computes feature vectors for zombie API endpoints to feed into
the ML risk scorer. Each feature is normalized to 0.0–1.0.

Features:
    1. Staleness (days since last commit on the file)
    2. Blast Radius (downstream reachable nodes)
    3. Auth Requirement (boolean → 0/1)
    4. Data Sensitivity (PII indicators in path/schema)
    5. HTTP Method Risk (DELETE > PUT > POST > GET)
    6. Test Coverage (endpoint appears in test files)

Architecture:
    EndpointNode + staleness data + test refs → feature vector dict
"""

import re
from dataclasses import dataclass, field

import structlog

from zombie_pipeline.graph_builder import EndpointNode

logger = structlog.get_logger(__name__)


# HTTP method risk weights (reuses concept from risk_scorer.py)
HTTP_METHOD_RISK = {
    "DELETE": 1.0,
    "PUT": 0.7,
    "PATCH": 0.7,
    "POST": 0.5,
    "GET": 0.2,
    "HEAD": 0.1,
    "OPTIONS": 0.1,
    "UNKNOWN": 0.3,
}

# PII / sensitive data path indicators (reuses from risk_scorer.py)
SENSITIVE_PATTERNS = {
    "pii": ["/user", "/profile", "/account", "/personal", "/customer", "/email", "/phone"],
    "financial": ["/payment", "/billing", "/transaction", "/invoice", "/charge", "/credit"],
    "auth": ["/auth", "/token", "/session", "/credential", "/login", "/password", "/reset"],
    "health": ["/healthcare", "/medical", "/patient"],
}

# Max staleness for normalization (365 days → 1.0)
MAX_STALENESS_DAYS = 365


@dataclass
class EndpointFeatures:
    """Feature vector for a zombie endpoint."""
    endpoint_id: str
    path: str
    method: str
    file_path: str
    line_number: int
    framework: str

    # Raw feature values
    staleness_days: int = 0
    blast_radius: int = 0
    has_auth: bool = False
    data_sensitivity: float = 0.0
    http_method_risk: float = 0.0
    test_coverage: bool = False

    # Normalized features (0.0 – 1.0)
    staleness_norm: float = 0.0
    blast_radius_norm: float = 0.0
    auth_score: float = 0.0

    # Computed risk score (set by ml_risk_scorer)
    risk_score: float = 0.0
    risk_level: str = "UNKNOWN"
    recommendations: list = field(default_factory=list)

    def to_feature_vector(self) -> list[float]:
        """Return the 6-element feature vector for ML prediction.

        Convention: higher value = higher risk.
        For test_coverage: 1.0 = NOT tested (risky), 0.0 = tested (safe).
        This matches the ML training data in ml_risk_scorer.py.
        """
        return [
            self.staleness_norm,
            self.blast_radius_norm,
            self.auth_score,
            self.data_sensitivity,
            self.http_method_risk,
            0.0 if self.test_coverage else 1.0,
        ]

    def to_dict(self) -> dict:
        """Serialize to dictionary for JSON output."""
        return {
            "endpoint": f"{self.method} {self.path}",
            "risk_score": round(self.risk_score, 4),
            "risk_level": self.risk_level,
            "staleness_days": self.staleness_days,
            "blast_radius": self.blast_radius,
            "has_auth": self.has_auth,
            "data_sensitivity": round(self.data_sensitivity, 3),
            "http_method_risk": round(self.http_method_risk, 3),
            "test_coverage": self.test_coverage,
            "file_path": self.file_path,
            "line_number": self.line_number,
            "framework": self.framework,
            "recommendations": self.recommendations,
        }


def _compute_data_sensitivity(path: str) -> float:
    """
    Score data sensitivity based on path patterns.

    Reuses logic from risk_scorer.py._score_data_sensitivity.
    """
    path_lower = path.lower()
    max_score = 0.1

    for category, patterns in SENSITIVE_PATTERNS.items():
        for pattern in patterns:
            if pattern in path_lower:
                if category in ("financial", "auth", "health"):
                    max_score = max(max_score, 0.9)
                else:
                    max_score = max(max_score, 0.6)

    return max_score


def _check_test_coverage(
    endpoint_path: str,
    test_refs: list[str],
) -> bool:
    """Check if an endpoint path appears in test file references."""
    path_lower = endpoint_path.lower()
    # Normalize the path for comparison
    normalized = re.sub(r"\{[^}]+\}", "", path_lower).rstrip("/")

    for ref in test_refs:
        ref_lower = ref.lower()
        ref_normalized = re.sub(r"\{[^}]+\}", "", ref_lower).rstrip("/")
        if normalized and normalized in ref_normalized:
            return True
        if ref_normalized and ref_normalized in normalized:
            return True

    return False


def compute_features(
    zombies: list[EndpointNode],
    staleness_data: dict[str, int],
    test_refs: list[str],
    max_blast_radius: int = 0,
) -> list[EndpointFeatures]:
    """
    Compute feature vectors for all zombie endpoints.

    Args:
        zombies: List of zombie EndpointNode instances.
        staleness_data: Dict of {file_path: days_since_last_commit}.
        test_refs: List of endpoint path references from test files.
        max_blast_radius: Maximum blast radius across all nodes (for normalization).

    Returns:
        List of EndpointFeatures with computed features.
    """
    if max_blast_radius == 0:
        max_blast_radius = max((z.blast_radius for z in zombies), default=1) or 1

    features_list = []

    for zombie in zombies:
        features = EndpointFeatures(
            endpoint_id=zombie.id,
            path=zombie.path,
            method=zombie.method,
            file_path=zombie.file_path,
            line_number=zombie.line_number,
            framework=zombie.framework,
        )

        # 1. Staleness
        features.staleness_days = staleness_data.get(zombie.file_path, 365)
        features.staleness_norm = min(features.staleness_days / MAX_STALENESS_DAYS, 1.0)

        # 2. Blast radius
        features.blast_radius = zombie.blast_radius
        features.blast_radius_norm = min(zombie.blast_radius / max_blast_radius, 1.0)

        # 3. Auth requirement (inverted: no auth = higher risk)
        features.has_auth = zombie.has_auth
        features.auth_score = 0.0 if zombie.has_auth else 1.0

        # 4. Data sensitivity
        features.data_sensitivity = _compute_data_sensitivity(zombie.path)

        # 5. HTTP method risk
        features.http_method_risk = HTTP_METHOD_RISK.get(
            zombie.method.upper(), 0.3
        )

        # 6. Test coverage
        features.test_coverage = _check_test_coverage(zombie.path, test_refs)

        features_list.append(features)

    logger.info("features_computed", zombie_count=len(features_list))
    return features_list
