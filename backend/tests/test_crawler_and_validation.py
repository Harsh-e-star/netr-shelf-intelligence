"""Tests for response validation and resumable QuickShelf crawler."""

from __future__ import annotations

import asyncio
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from backend.app.crawler.quickshelf_crawler import QuickShelfCrawler
from backend.app.database.db import connect, init_db
from backend.app.validation.response_validator import validate_search_response


def test_response_validator_edge_cases():
    # Valid empty search (total=0)
    vr_empty = validate_search_response(
        requested_store="S01",
        requested_keyword="matcha powder",
        requested_day="2026-11-01",
        requested_page=1,
        http_status=200,
        payload={"store_id": "S01", "keyword": "matcha powder", "day": "2026-11-01", "page": 1, "total": 0, "has_next": False, "results": []},
    )
    assert vr_empty.valid is True

    # Soft failure: HTTP 200 missing total
    vr_soft = validate_search_response(
        requested_store="S01",
        requested_keyword="protein bar",
        requested_day="2026-11-01",
        requested_page=1,
        http_status=200,
        payload={"store_id": "S01", "keyword": "protein bar", "day": "2026-11-01", "page": 1, "has_next": False, "results": []},
    )
    assert vr_soft.valid is False
    assert vr_soft.retryable is True

    # Store identity mismatch -> quarantine
    vr_mis = validate_search_response(
        requested_store="S02",
        requested_keyword="oats",
        requested_day="2026-11-01",
        requested_page=1,
        http_status=200,
        payload={"store_id": "S01", "keyword": "oats", "day": "2026-11-01", "page": 1, "total": 0, "has_next": False, "results": []},
    )
    assert vr_mis.valid is False
    assert vr_mis.quarantine is True


def _start_mock():
    state = {"soft_once": False}

    class H(BaseHTTPRequestHandler):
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
            q = {k: v[0] for k, v in parse_qs(u.query).items()}
            if u.path == "/v1/stores":
                return self._send(200, {"stores": [{"store_id": "S01", "name": "Koramangala", "city": "Bengaluru", "lat": 12.9, "lng": 77.6}, {"store_id": "S02", "name": "Indiranagar", "city": "Bengaluru", "lat": 12.9, "lng": 77.6}]})
            if u.path == "/v1/keywords":
                return self._send(200, {"keywords": [{"keyword": "protein bar", "monthly_searches": 92000}, {"keyword": "oats", "monthly_searches": 64000}]})
            store, kw, day, page = q["store"], q["keyword"], q["day"], int(q.get("page", "1"))
            if store == "S01" and kw == "protein bar" and day == "2026-11-01" and page == 1 and not state["soft_once"]:
                state["soft_once"] = True
                return self._send(200, {"store_id": store, "keyword": kw, "day": day, "page": page, "has_next": False, "results": []})
            if store == "S02" and kw == "oats" and day == "2026-11-02":
                return self._send(200, {"store_id": "S01", "keyword": kw, "day": day, "page": page, "total": 0, "has_next": False, "results": []})
            if store == "S02" and kw == "protein bar" and day == "2026-11-02" and page > 1:
                return self._send(502, {"error": "upstream_unavailable"})
            if page == 1:
                rows = [{"position": i, "product_id": f"P{i:03d}", "title": f"Item {i}", "brand": "Peakfuel" if i in (2, 3) else "Brawn", "price": 90, "mrp": 100, "in_stock": True, "sponsored": i in (1, 5)} for i in range(1, 9)]
                return self._send(200, {"store_id": store, "keyword": kw, "day": day, "page": 1, "total": 10, "has_next": True, "results": rows})
            rows = [{"position": i, "product_id": f"P{i:03d}", "title": f"Item {i}", "brand": "Brawn", "price": 90, "mrp": 100, "in_stock": True, "sponsored": False} for i in range(9, 11)]
            return self._send(200, {"store_id": store, "keyword": kw, "day": day, "page": 2, "total": 10, "has_next": False, "results": rows})

    srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, srv.server_address[1]


def test_crawler_resume_and_quarantine(tmp_path: Path):
    srv, port = _start_mock()
    db_path = tmp_path / "crawler.db"
    days = ["2026-11-01", "2026-11-02"]
    try:
        c1 = QuickShelfCrawler(base_url=f"http://127.0.0.1:{port}", db_path=db_path, concurrency=1, rate_limit=50.0, max_attempts=3, days=days)

        async def run_interrupt():
            task = asyncio.create_task(c1.run())
            while c1.stats["tasks_completed"] < 2:
                await asyncio.sleep(0.02)
            c1.request_stop()
            return await task

        r1 = asyncio.run(run_interrupt())
        assert r1["status"] == "interrupted"

        c2 = QuickShelfCrawler(base_url=f"http://127.0.0.1:{port}", db_path=db_path, concurrency=2, rate_limit=50.0, max_attempts=3, days=days)
        r2 = asyncio.run(c2.run())
        assert r2["status"] == "complete"
        assert r2["pending_at_start"] < 8

        conn = connect(db_path)
        statuses = {
            (r["store_id"], r["keyword"], r["day"]): r["status"]
            for r in conn.execute("SELECT ct.store_id, k.keyword, ct.day, ct.status FROM crawl_tasks ct JOIN keywords k ON k.keyword_id=ct.keyword_id").fetchall()
        }
        assert statuses[("S01", "protein bar", "2026-11-01")] == "complete"
        assert statuses[("S02", "oats", "2026-11-02")] == "quarantined"
        assert statuses[("S02", "protein bar", "2026-11-02")] == "partial"
        conn.close()
    finally:
        srv.shutdown()
