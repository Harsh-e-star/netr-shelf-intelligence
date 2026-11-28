"""Regression tests for issues uncovered during the independent engineering audit."""

from __future__ import annotations

import asyncio
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

import pytest
from fastapi.testclient import TestClient

from backend.app.ai.assistant import answer_question
from backend.app.analytics.engine import get_stock_analytics
from backend.app.crawler.quickshelf_crawler import QuickShelfCrawler
from backend.app.database.db import connect, init_db, transaction
from backend.app.main import app
from backend.app.schemas.models import AskRequest


def test_bounded_429_retries(tmp_path: Path):
    """Persistent 429 must terminate within max_rate_limit_hits instead of looping forever."""

    class Always429(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _send(self, code, body, headers=None):
            b = json.dumps(body).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(b)))
            for k, v in (headers or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(b)

        def do_GET(self):
            u = urlparse(self.path)
            if u.path == "/v1/stores":
                return self._send(200, {"stores": [{"store_id": "S01", "name": "Koramangala", "city": "Bengaluru", "lat": 12.9, "lng": 77.6}]})
            if u.path == "/v1/keywords":
                return self._send(200, {"keywords": [{"keyword": "protein bar", "monthly_searches": 92000}]})
            return self._send(429, {"error": "rate_limited"}, {"Retry-After": "0"})

    srv = ThreadingHTTPServer(("127.0.0.1", 0), Always429)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    db_path = tmp_path / "r429.db"
    try:
        c = QuickShelfCrawler(
            base_url=f"http://127.0.0.1:{srv.server_address[1]}",
            db_path=db_path,
            concurrency=1,
            rate_limit=100.0,
            max_attempts=3,
            days=["2026-11-01"],
        )
        res = asyncio.run(c.run())
        assert res["status"] == "complete"
        assert res["failed_requests"] == 1
        assert res["rate_limits"] == 12
    finally:
        srv.shutdown()


def test_stock_consecutive_streak_respects_missing_days(tmp_path: Path):
    """Missing calendar day between OOS observations must break consecutive OOS streak."""
    db_path = tmp_path / "streak.db"
    conn = connect(db_path)
    init_db(conn)
    with transaction(conn):
        conn.execute("INSERT INTO stores VALUES ('S01', 'Koramangala', 'Bengaluru', 12.9, 77.6)")
        conn.execute("INSERT INTO keywords (keyword_id, keyword, monthly_searches) VALUES (1, 'protein bar', 92000)")
        # Day 1, 2, 4 are OOS; Day 3 is missing -> trailing streak should be 1 (Day 4 only), not 3!
        for d in ("2026-11-01", "2026-11-02", "2026-11-04"):
            conn.execute(
                "INSERT INTO crawl_tasks VALUES ('S01', 1, ?, 'complete', 1, 1, 1, 1, 1, 1, NULL, ?)",
                (d, f"{d}T00:00:00Z"),
            )
            conn.execute(
                "INSERT INTO search_results VALUES ('S01', 1, ?, 1, 'P001', 'Peakfuel Bar', 'Peakfuel', 90, 100, 0, 0, 1, ?)",
                (d, f"{d}T00:00:00Z"),
            )
    stock = get_stock_analytics(conn)
    conn.close()
    assert len(stock["issues"]) == 1
    iss = stock["issues"][0]
    assert iss["consecutive_oos_days_at_end"] == 1
    assert iss["missing_days_in_span"] == 1


def test_out_of_range_non_november_guardrail(tmp_path: Path, monkeypatch):
    db_path = tmp_path / "oor.db"
    conn = connect(db_path)
    init_db(conn)
    with transaction(conn):
        conn.execute("INSERT INTO stores VALUES ('S01', 'Koramangala', 'Bengaluru', 12.9, 77.6)")
        conn.execute("INSERT INTO keywords (keyword_id, keyword, monthly_searches) VALUES (1, 'protein bar', 92000)")
        conn.execute("INSERT INTO crawl_tasks VALUES ('S01', 1, '2026-11-01', 'complete', 0, 1, 1, 1, 1, 1, NULL, '2026-11-01T00:00:00Z')")
    conn.close()

    for q in ("What happened on December 5?", "Show visibility for 2026-10-15"):
        res = asyncio.run(answer_question(AskRequest(question=q), db_path=db_path))
        assert res.provider == "guardrail"


@pytest.mark.frontend_build
def test_root_serves_frontend_dist():
    assert (Path(__file__).resolve().parents[2] / "frontend/dist/index.html").is_file(), "Run make build before the full integration suite"
    client = TestClient(app)
    r = client.get("/")
    assert r.status_code == 200
    assert "Netr Shelf Intelligence" in r.text
