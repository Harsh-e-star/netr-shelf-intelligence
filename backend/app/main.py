"""FastAPI application for Netr Shelf Intelligence."""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.ai.assistant import answer_question
from backend.app.analytics import engine
from backend.app.config import get_settings
from backend.app.database.db import connect, init_db
from backend.app.schemas.models import AskRequest, AskResponse
from backend.app.validation.quality_engine import get_quality_issues, get_quality_summary

settings = get_settings()

app = FastAPI(
    title="Netr Shelf Intelligence API",
    version="0.2.0",
    description="Quick-commerce shelf visibility, data quality, and grounded AI analytics for Peakfuel.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_conn():
    conn = connect()
    init_db(conn)
    return conn


@app.get("/api/health")
def health() -> dict:
    s = get_settings()
    return {"ok": True, "llm_configured": bool(s.llm_api_key), "llm_provider": s.llm_provider}


@app.get("/api/metadata")
def metadata() -> dict:
    conn = _get_conn()
    try:
        return engine.get_metadata(conn)
    finally:
        conn.close()


@app.get("/api/dashboard/summary")
def dashboard_summary(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> dict:
    conn = _get_conn()
    try:
        return engine.get_dashboard_summary(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/analytics/visibility")
def analytics_visibility(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> dict:
    conn = _get_conn()
    try:
        return engine.get_visibility(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/analytics/trends")
def analytics_trends(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> list[dict]:
    conn = _get_conn()
    try:
        return engine.get_trends(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/analytics/keywords")
def analytics_keywords(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> list[dict]:
    conn = _get_conn()
    try:
        return engine.get_keyword_intelligence(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/analytics/stores")
def analytics_stores(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> list[dict]:
    conn = _get_conn()
    try:
        return engine.get_store_performance(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/analytics/competitors")
def analytics_competitors(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> dict:
    conn = _get_conn()
    try:
        return engine.get_competitor_intelligence(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/analytics/stock")
def analytics_stock(
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> dict:
    conn = _get_conn()
    try:
        return engine.get_stock_analytics(
            conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
        )
    finally:
        conn.close()


@app.get("/api/quality/summary")
def quality_summary() -> dict:
    conn = _get_conn()
    try:
        return get_quality_summary(conn)
    finally:
        conn.close()


@app.get("/api/quality/issues")
def quality_issues(limit: int = Query(50, ge=1, le=500), offset: int = Query(0, ge=0)) -> dict:
    conn = _get_conn()
    try:
        items = get_quality_issues(conn, limit=limit, offset=offset)
        return {"limit": limit, "offset": offset, "count": len(items), "issues": items}
    finally:
        conn.close()


@app.get("/api/crawl/status")
def crawl_status() -> dict:
    conn = _get_conn()
    try:
        runs = [dict(r) for r in conn.execute("SELECT * FROM crawl_runs ORDER BY run_id DESC LIMIT 5").fetchall()]
        q = get_quality_summary(conn)
        return {"recent_runs": runs, "coverage": q}
    finally:
        conn.close()


@app.post("/api/ai/ask", response_model=AskResponse)
async def ai_ask(req: AskRequest) -> AskResponse:
    return await answer_question(req)


FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
