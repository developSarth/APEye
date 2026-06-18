"""
ML Risk Scorer Module
======================

Scores zombie API endpoints using a machine learning model
(GradientBoostingClassifier from scikit-learn).

The model is trained on synthetic labeled data derived from
feature heuristics. In production, this would be replaced
by a model trained on historical zombie API data.

Falls back to a weighted formula if the model fails.

Architecture:
    EndpointFeatures → ML model → risk_score (0.0 – 1.0)
"""

import numpy as np
import structlog

logger = structlog.get_logger(__name__)

try:
    from sklearn.ensemble import GradientBoostingClassifier
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False
    logger.warning("scikit-learn not installed — using fallback scoring")

from zombie_pipeline.feature_engineer import EndpointFeatures


# Feature weights for fallback scoring (mirrors risk_scorer.py pattern)
FALLBACK_WEIGHTS = {
    "staleness":       0.25,
    "blast_radius":    0.05,
    "auth":            0.20,
    "sensitivity":     0.15,
    "method_risk":     0.20,
    "test_coverage":   0.15,
}


def _build_synthetic_training_data(n_samples: int = 500):
    """
    Generate synthetic training data for the risk model.

    Creates feature vectors with heuristic-based labels:
        - HIGH risk (label=1): stale + no auth + sensitive + dangerous method
        - LOW risk (label=0): fresh + has auth + tested + safe method
    """
    rng = np.random.RandomState(42)

    X = rng.rand(n_samples, 6)  # 6 features
    y = np.zeros(n_samples, dtype=int)

    for i in range(n_samples):
        staleness, blast, auth, sensitivity, method_risk, test = X[i]

        # Heuristic labeling
        risk_score = (
            staleness * 0.25 +
            blast * 0.05 +
            auth * 0.20 +
            sensitivity * 0.15 +
            method_risk * 0.20 +
            (1.0 - test) * 0.15
        )

        # Add noise
        risk_score += rng.normal(0, 0.05)
        risk_score = np.clip(risk_score, 0.0, 1.0)

        y[i] = 1 if risk_score >= 0.5 else 0

    return X, y


def _train_model():
    """Train the risk scoring model on synthetic data."""
    if not HAS_SKLEARN:
        return None

    try:
        X, y = _build_synthetic_training_data(n_samples=1000)
        model = GradientBoostingClassifier(
            n_estimators=100,
            max_depth=4,
            learning_rate=0.1,
            random_state=42,
        )
        model.fit(X, y)
        logger.info("ml_risk_model_trained", samples=len(X))
        return model
    except Exception as e:
        logger.error("ml_model_training_failed", error=str(e))
        return None


# Train model once at module load
_model = _train_model()


def _fallback_score(features: EndpointFeatures) -> float:
    """Compute risk score using weighted formula (no ML)."""
    score = (
        features.staleness_norm * FALLBACK_WEIGHTS["staleness"] +
        features.blast_radius_norm * FALLBACK_WEIGHTS["blast_radius"] +
        features.auth_score * FALLBACK_WEIGHTS["auth"] +
        features.data_sensitivity * FALLBACK_WEIGHTS["sensitivity"] +
        features.http_method_risk * FALLBACK_WEIGHTS["method_risk"] +
        (0.0 if features.test_coverage else 1.0) * FALLBACK_WEIGHTS["test_coverage"]
    )
    return round(min(max(score, 0.0), 1.0), 4)


def _determine_risk_level(score: float) -> str:
    """Map score to risk level string."""
    if score >= 0.8:
        return "CRITICAL"
    elif score >= 0.6:
        return "HIGH"
    elif score >= 0.4:
        return "MEDIUM"
    elif score >= 0.2:
        return "LOW"
    return "INFO"


def _generate_recommendations(features: EndpointFeatures) -> list[str]:
    """Generate actionable recommendations based on feature values."""
    recs = []

    if features.staleness_days > 180:
        recs.append(f"Endpoint file hasn't been updated in {features.staleness_days} days — review and deprecate if unused")
    elif features.staleness_days > 90:
        recs.append(f"Endpoint file is {features.staleness_days} days stale — verify it's still needed")

    if not features.has_auth:
        recs.append("Add authentication — this endpoint has no auth protection")

    if features.http_method_risk >= 0.7:
        recs.append(f"High-risk {features.method} method — ensure proper authorization and audit logging")

    if features.data_sensitivity >= 0.6:
        recs.append("Endpoint may handle sensitive data — ensure encryption and access controls")

    if not features.test_coverage:
        recs.append("No test coverage detected — add tests before decommissioning decision")

    if features.blast_radius > 0:
        recs.append(f"Blast radius: {features.blast_radius} downstream dependencies — coordinate removal carefully")

    if not recs:
        recs.append("Schedule review — monitor for continued inactivity")

    return recs


def score_zombies(features_list: list[EndpointFeatures]) -> list[EndpointFeatures]:
    """
    Score all zombie endpoints using the ML model or fallback formula.

    Args:
        features_list: List of EndpointFeatures with computed features.

    Returns:
        Same list with risk_score, risk_level, and recommendations populated.
    """
    if not features_list:
        return features_list

    if _model is not None and HAS_SKLEARN:
        try:
            # Build feature matrix
            X = np.array([f.to_feature_vector() for f in features_list])

            # Get probability of high-risk class
            probabilities = _model.predict_proba(X)[:, 1]

            for i, features in enumerate(features_list):
                features.risk_score = round(float(probabilities[i]), 4)
                features.risk_level = _determine_risk_level(features.risk_score)
                features.recommendations = _generate_recommendations(features)

            logger.info("ml_scoring_complete", scored=len(features_list))
            return features_list

        except Exception as e:
            logger.error("ml_scoring_failed_fallback", error=str(e))

    # Fallback scoring
    for features in features_list:
        features.risk_score = _fallback_score(features)
        features.risk_level = _determine_risk_level(features.risk_score)
        features.recommendations = _generate_recommendations(features)

    logger.info("fallback_scoring_complete", scored=len(features_list))
    return features_list
