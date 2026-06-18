"""
API Digital Twin Platform — Main Application
=============================================

FastAPI application entry point that wires together all subsystems:
    - API Discovery Engine (scanner, mapper, discovery routes)
    - Digital Twin Engine (twin builder, behavior model, traffic simulator)
    - Risk Intelligence Engine (anomaly detector, zombie detector, risk scorer)
    - Data Layer (storage, logs ingestion, telemetry pipeline)
    - Integrations (GitHub, Slack, alert system)

Architecture:
    FastAPI App → Routers → Services → Data Layer → PostgreSQL / Redis

Run:
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from contextlib import asynccontextmanager
from datetime import datetime, timezone

import structlog
import uvicorn
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from config import get_settings
from data.storage import get_db_session, init_database, shutdown_database

# Routers
from api_scanner.api_discovery import router as discovery_router
from integrations.alert_system import router as alerts_router

# Services
from data.logs_ingestion import LogsIngestionService
from data.telemetry_pipeline import TelemetryPipeline
from digital_twin.twin_builder import TwinBuilder
from digital_twin.traffic_simulator import TrafficSimulator, NORMAL_TRAFFIC, SPIKE_TRAFFIC, DEGRADED_TRAFFIC, DDOS_PATTERN, ZOMBIE_PATTERN, TrafficPattern
from risk_engine.anomaly_detector import AnomalyDetector
from risk_engine.zombie_api_detector import ZombieApiDetector
from risk_engine.risk_scorer import RiskScorer
from ai_assistant.chatbot import Chatbot
from repo_analyzer import analyze_repository, get_analysis_status, get_analysis_results
from zombie_pipeline.pipeline import run_zombie_pipeline, get_scan_status, get_scan_results

logger = structlog.get_logger(__name__)
settings = get_settings()


import logging

_LOG_LEVELS = {
    "DEBUG": logging.DEBUG,
    "INFO": logging.INFO,
    "WARNING": logging.WARNING,
    "ERROR": logging.ERROR,
    "CRITICAL": logging.CRITICAL,
}

structlog.configure(
    processors=[
        structlog.processors.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.dev.ConsoleRenderer(),
    ],
    wrapper_class=structlog.make_filtering_bound_logger(
        _LOG_LEVELS.get(settings.LOG_LEVEL.upper(), logging.INFO)
    ),
)


# ---------------------------------------------------------------------------
# Application Lifecycle
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifecycle manager.

    Startup:
        - Initialize database tables
        - Log configuration
    Shutdown:
        - Close database connections
    """
    logger.info(
        "application_starting",
        app=settings.APP_NAME,
        version=settings.APP_VERSION,
        debug=settings.DEBUG,
    )

    # Initialize database
    await init_database()

    # Initialize chatbot singleton
    app.state.chatbot = Chatbot(
        github_token=settings.integrations.GITHUB_TOKEN,
        github_repo=settings.integrations.GITHUB_REPO,
        llm_backend="auto",
    )
    logger.info(
        "chatbot_initialized",
        github_configured=app.state.chatbot.is_configured,
        repo=settings.integrations.GITHUB_REPO,
    )

    logger.info("startup_complete")

    yield

    # Shutdown
    await shutdown_database()
    logger.info("application_shutdown")


# ---------------------------------------------------------------------------
# FastAPI Application
# ---------------------------------------------------------------------------

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "AI-powered API security and observability platform. "
        "Discovers APIs, builds digital twins, detects anomalies, "
        "identifies zombie APIs, and scores risk."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Include Routers
# ---------------------------------------------------------------------------

app.include_router(discovery_router, prefix=settings.API_PREFIX)
app.include_router(alerts_router, prefix=settings.API_PREFIX)


# ---------------------------------------------------------------------------
# Request/Response Schemas for Direct Routes
# ---------------------------------------------------------------------------

class IngestLogsRequest(BaseModel):
    """Request to ingest API traffic logs."""
    logs: list[dict] = Field(..., description="List of JSON log entries")


class SimulateTrafficRequest(BaseModel):
    """Request to simulate API traffic."""
    endpoint_id: str | None = Field(None, description="Specific endpoint or None for all")
    pattern: str = Field(default="normal", description="Traffic pattern: normal, spike, degraded, ddos, zombie")
    record_count: int = Field(default=100, ge=1, le=10000)


class RunAnalysisRequest(BaseModel):
    """Request to run risk analysis."""
    endpoint_id: str | None = Field(None, description="Specific endpoint or None for all")


class ChatRequest(BaseModel):
    """Request to send a chat message."""
    message: str = Field(..., min_length=1, max_length=2000, description="User message")


class AnalyzeRepoRequest(BaseModel):
    """Request to analyze a GitHub repository."""
    repo_url: str = Field(..., description="GitHub repository URL (e.g. https://github.com/owner/repo)")


class ZombieScanRequest(BaseModel):
    """Request to run zombie API detection on a GitHub repository."""
    repo_url: str = Field(..., description="GitHub repository URL (e.g. https://github.com/owner/repo)")
    branch: str | None = Field(default=None, description="Git branch to analyze (default: repo's default branch)")


# ---------------------------------------------------------------------------
# Health & System Routes
# ---------------------------------------------------------------------------

@app.get("/", tags=["System"])
async def root():
    """Platform root endpoint with system information."""
    return {
        "platform": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "operational",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "docs": "/docs",
    }


@app.get("/health", tags=["System"])
async def health_check():
    """Health check for load balancers and monitoring."""
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": settings.APP_VERSION,
    }


# ---------------------------------------------------------------------------
# Telemetry & Data Routes
# ---------------------------------------------------------------------------

@app.post(f"{settings.API_PREFIX}/telemetry/ingest", tags=["Telemetry"])
async def ingest_logs(
    request: IngestLogsRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """
    Ingest API traffic logs for telemetry processing.

    Accepts JSON-formatted log entries and persists them
    as TelemetryRecords for downstream processing.
    """
    service = LogsIngestionService(db)
    count = await service.ingest_json_logs(request.logs)
    return {
        "message": f"Successfully ingested {count} log entries",
        "ingested": count,
    }


@app.post(f"{settings.API_PREFIX}/telemetry/process", tags=["Telemetry"])
async def process_telemetry(
    batch_size: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db_session),
):
    """
    Process unprocessed telemetry records.

    Runs the telemetry pipeline to aggregate traffic data,
    update endpoint metrics, and refresh behavioral baselines.
    """
    pipeline = TelemetryPipeline(db)
    processed = await pipeline.process_batch(batch_size=batch_size)
    stats = await pipeline.get_pipeline_stats()
    return {
        "message": f"Processed {processed} records",
        "processed": processed,
        "pipeline_stats": stats,
    }


@app.get(f"{settings.API_PREFIX}/telemetry/stats", tags=["Telemetry"])
async def telemetry_stats(db: AsyncSession = Depends(get_db_session)):
    """Get telemetry pipeline statistics."""
    pipeline = TelemetryPipeline(db)
    return await pipeline.get_pipeline_stats()


# ---------------------------------------------------------------------------
# Digital Twin Routes
# ---------------------------------------------------------------------------

@app.get(f"{settings.API_PREFIX}/twin/snapshot", tags=["Digital Twin"])
async def get_twin_snapshot(db: AsyncSession = Depends(get_db_session)):
    """
    Get a complete Digital Twin snapshot of the API ecosystem.

    Returns the current state of all endpoints, behaviors,
    dependencies, health metrics, and risk overview.
    """
    builder = TwinBuilder(db)
    snapshot = await builder.build_snapshot()
    return snapshot.to_dict()


@app.post(f"{settings.API_PREFIX}/twin/simulate", tags=["Digital Twin"])
async def simulate_traffic(
    request: SimulateTrafficRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """
    Simulate API traffic for testing and demonstration.

    Generates synthetic telemetry records based on the selected
    traffic pattern and endpoint behavioral baselines.
    """
    simulator = TrafficSimulator(db)

    # Map pattern name to TrafficPattern
    patterns = {
        "normal": NORMAL_TRAFFIC,
        "spike": SPIKE_TRAFFIC,
        "degraded": DEGRADED_TRAFFIC,
        "ddos": DDOS_PATTERN,
        "zombie": ZOMBIE_PATTERN,
    }
    pattern = patterns.get(request.pattern, NORMAL_TRAFFIC)

    records = await simulator.simulate_traffic(
        endpoint_id=request.endpoint_id,
        pattern=pattern,
        record_count=request.record_count,
    )

    return {
        "message": f"Simulated {len(records)} traffic records",
        "pattern": request.pattern,
        "records_generated": len(records),
    }


@app.get(f"{settings.API_PREFIX}/twin/simulate/patterns", tags=["Digital Twin"])
async def get_traffic_patterns():
    """List available traffic simulation patterns."""
    return TrafficSimulator.get_available_patterns()


# ---------------------------------------------------------------------------
# Risk Intelligence Routes
# ---------------------------------------------------------------------------

@app.post(f"{settings.API_PREFIX}/risk/analyze", tags=["Risk Intelligence"])
async def run_risk_analysis(
    request: RunAnalysisRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """
    Run comprehensive risk analysis.

    Performs anomaly detection, zombie API scanning, and
    risk scoring for specified or all endpoints.
    """
    results = {}

    # Anomaly Detection
    detector = AnomalyDetector(db)
    anomalies = await detector.detect_anomalies(endpoint_id=request.endpoint_id)
    results["anomalies"] = {
        "count": len(anomalies),
        "details": [a.to_dict() for a in anomalies],
    }

    # Zombie Detection
    zombie_detector = ZombieApiDetector(db)
    zombies = await zombie_detector.scan_for_zombies()
    results["zombies"] = {
        "count": len(zombies),
        "details": [z.to_dict() for z in zombies],
    }

    # Risk Scoring
    scorer = RiskScorer(db)
    if request.endpoint_id:
        score = await scorer.score_endpoint(request.endpoint_id)
        results["risk_scores"] = {
            "scored": 1 if score else 0,
            "summary": await scorer.get_risk_summary(),
        }
    else:
        scores = await scorer.score_all_endpoints()
        results["risk_scores"] = {
            "scored": len(scores),
            "summary": await scorer.get_risk_summary(),
        }

    return results


@app.get(f"{settings.API_PREFIX}/risk/scores", tags=["Risk Intelligence"])
async def get_risk_scores(db: AsyncSession = Depends(get_db_session)):
    """Get risk score summary across all endpoints."""
    scorer = RiskScorer(db)
    return await scorer.get_risk_summary()


@app.post(f"{settings.API_PREFIX}/risk/detect-anomalies", tags=["Risk Intelligence"])
async def detect_anomalies(
    endpoint_id: str | None = Query(None),
    db: AsyncSession = Depends(get_db_session),
):
    """
    Run anomaly detection on specified or all endpoints.
    """
    detector = AnomalyDetector(db)
    anomalies = await detector.detect_anomalies(endpoint_id=endpoint_id)
    return {
        "anomalies_found": len(anomalies),
        "results": [a.to_dict() for a in anomalies],
    }


@app.post(f"{settings.API_PREFIX}/risk/detect-zombies", tags=["Risk Intelligence"])
async def detect_zombies(db: AsyncSession = Depends(get_db_session)):
    """
    Scan for zombie APIs across all endpoints.
    """
    detector = ZombieApiDetector(db)
    zombies = await detector.scan_for_zombies()
    return {
        "zombies_found": len(zombies),
        "results": [z.to_dict() for z in zombies],
    }


# ---------------------------------------------------------------------------
# Dashboard Data Routes
# ---------------------------------------------------------------------------

@app.get(f"{settings.API_PREFIX}/dashboard/overview", tags=["Dashboard"])
async def dashboard_overview(db: AsyncSession = Depends(get_db_session)):
    """
    Get unified dashboard overview with data for all widgets.

    Returns combined data for the API Map, Risk Dashboard,
    and Traffic Visualizer frontend components.
    """
    builder = TwinBuilder(db)
    snapshot = await builder.build_snapshot()
    twin_data = snapshot.to_dict()

    scorer = RiskScorer(db)
    risk_summary = await scorer.get_risk_summary()

    pipeline = TelemetryPipeline(db)
    telemetry_stats = await pipeline.get_pipeline_stats()

    return {
        "health_metrics": twin_data["health_metrics"],
        "risk_overview": risk_summary,
        "alerts_summary": twin_data["alerts_summary"],
        "telemetry_stats": telemetry_stats,
        "endpoint_count": twin_data["health_metrics"]["total_endpoints"],
        "service_count": twin_data["health_metrics"]["total_services"],
        "generated_at": twin_data["generated_at"],
    }


# ---------------------------------------------------------------------------
# Chatbot Routes
# ---------------------------------------------------------------------------

@app.post(f"{settings.API_PREFIX}/chatbot/chat", tags=["Chatbot"])
async def chatbot_chat(request: ChatRequest):
    """
    Send a message to the AI chatbot.

    The chatbot fetches real-time data from GitHub and uses
    NVIDIA Qwen 3.5 to generate a grounded response.
    """
    chatbot: Chatbot = app.state.chatbot
    result = await chatbot.chat(request.message)
    return result


@app.get(f"{settings.API_PREFIX}/chatbot/history", tags=["Chatbot"])
async def chatbot_history():
    """Get the chatbot conversation history."""
    chatbot: Chatbot = app.state.chatbot
    return {
        "history": chatbot.get_conversation_history(),
        "count": len(chatbot.get_conversation_history()),
    }


@app.post(f"{settings.API_PREFIX}/chatbot/clear", tags=["Chatbot"])
async def chatbot_clear():
    """Clear the chatbot conversation history."""
    chatbot: Chatbot = app.state.chatbot
    chatbot.clear_history()
    return {"message": "Conversation history cleared"}


@app.get(f"{settings.API_PREFIX}/chatbot/suggestions", tags=["Chatbot"])
async def chatbot_suggestions():
    """Get example questions the chatbot can answer."""
    return {
        "suggestions": Chatbot.get_supported_questions(),
    }


# ---------------------------------------------------------------------------
# Repository Analysis
# ---------------------------------------------------------------------------


@app.post(f"{settings.API_PREFIX}/repo/analyze", tags=["Repository Analysis"])
async def analyze_repo(request: AnalyzeRepoRequest):
    """
    Analyze a GitHub repository.

    Fetches the repo via GitHub REST API, extracts structure, languages,
    dependencies, key modules, recent commits, and contributors.
    """
    try:
        results = await analyze_repository(request.repo_url)
        return {"status": "done", "results": results}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("repo_analyze_endpoint_error", error=str(e))
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.get(f"{settings.API_PREFIX}/repo/status", tags=["Repository Analysis"])
async def repo_analysis_status():
    """Get the current status of the repository analysis."""
    return get_analysis_status()


@app.get(f"{settings.API_PREFIX}/repo/results", tags=["Repository Analysis"])
async def repo_analysis_results():
    """Get the most recent repository analysis results."""
    results = get_analysis_results()
    if results is None:
        return {"status": "no_analysis", "results": None}
    return {"status": "done", "results": results}


# ---------------------------------------------------------------------------
# Zombie API Detection Pipeline
# ---------------------------------------------------------------------------

@app.post(f"{settings.API_PREFIX}/zombie/scan", tags=["Zombie Pipeline"])
async def zombie_scan(request: ZombieScanRequest):
    """
    Run the zombie API detection pipeline on a GitHub repository.

    Fetches the repo, extracts API endpoints, builds a call graph,
    detects unused (zombie) endpoints, and scores risk via ML.
    """
    try:
        results = await run_zombie_pipeline(
            repo_url=request.repo_url,
            branch=request.branch,
        )
        return {"status": "done", "results": results}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error("zombie_scan_endpoint_error", error=str(e))
        raise HTTPException(status_code=500, detail=f"Scan failed: {str(e)}")


@app.get(f"{settings.API_PREFIX}/zombie/results", tags=["Zombie Pipeline"])
async def zombie_results():
    """Get the most recent zombie scan results."""
    results = get_scan_results()
    if results is None:
        return {"status": "no_scan", "results": None}
    return {"status": "done", "results": results}


@app.get(f"{settings.API_PREFIX}/zombie/status", tags=["Zombie Pipeline"])
async def zombie_status():
    """Get the current status of the zombie scan."""
    return get_scan_status()


# ---------------------------------------------------------------------------
# Chat UI — Serve Frontend
# ---------------------------------------------------------------------------

import pathlib

_FRONTEND_DIR = pathlib.Path(__file__).resolve().parent.parent / "frontend"


@app.get("/chat", tags=["Chat UI"], include_in_schema=False)
async def serve_chat_ui():
    """Serve the chatbot web interface."""
    chat_html = _FRONTEND_DIR / "chatbot" / "chat_ui.html"
    if chat_html.exists():
        return FileResponse(str(chat_html), media_type="text/html")
    raise HTTPException(status_code=404, detail="Chat UI not found")


# ---------------------------------------------------------------------------
# Entry Point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower(),
    )
