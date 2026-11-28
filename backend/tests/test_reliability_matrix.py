"""Expanded reliability tests covering failure modes, idempotency, analytics, and LLM tool loop."""

from __future__ import annotations

import asyncio
import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from backend.app.ai.assistant import answer_question
from backend.app.analytics.engine import compare_periods, get_visibility
from backend.app.crawler.quickshelf_crawler import QuickShelfCrawler
from backend.app.database.db import connect, init_db, transaction
from backend.app.schemas.models import AskRequest
from backend.app.validation.response_validator import validate_search_response


def test_validator_rejects_all_malformed_variants():
    base = {
        "store_id": "S01", "keyword": "protein bar", "day": "2026-11-01",
        "page": 1, "total": 2, "has_next": False,
        "results": [
            {"position": 1, "product_id": "P001", "title": "A", "brand": "Peakfuel", "price": 90, "mrp": 100, "in_stock": True, "sponsored": False},
            {"position": 2, "product_id": "P002", "title": "B", "brand": "Brawn", "price": 90, "mrp": 100, "in_stock": True, "sponsored": False},
        ],
    }
    # Wrong keyword
    p = {**base, "keyword": "oats"}
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=1, http_status=200, payload=p).quarantine is True
    # Wrong day
    p = {**base, "day": "2026-11-02"}
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=1, http_status=200, payload=p).quarantine is True
    # Wrong page
    p = {**base, "page": 2}
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=1, http_status=200, payload=p).quarantine is True
    # Duplicate position
    p = {**base, "results": [base["results"][0], {**base["results"][1], "position": 1}]}
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=1, http_status=200, payload=p).quarantine is True
    # Duplicate product_id
    p = {**base, "results": [base["results"][0], {**base["results"][1], "product_id": "P001"}]}
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=1, http_status=200, payload=p).quarantine is True
    # Inconsistent total across pages
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=2, http_status=200, payload={**base, "page": 2, "total": 10}, expected_total_from_prev_page=16).quarantine is True
    # Invalid JSON root
    assert validate_search_response(requested_store="S01", requested_keyword="protein bar", requested_day="2026-11-01", requested_page=1, http_status=200, payload=["not-a-dict"]).valid is False


def test_crawler_500_timeout_invalid_json_and_idempotent_rerun(tmp_path: Path):
    """Verify transient 500, timeout, and invalid JSON recover, and rerun makes 0 search calls."""
    calls = {"search": 0, "seq": 0}

    class FlakyServer(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _send(self, code, raw_bytes):
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw_bytes)))
            self.end_headers()
            self.wfile.write(raw_bytes)

        def do_GET(self):
            u = urlparse(self.path)
            if u.path == "/v1/stores":
                return self._send(200, json.dumps({"stores": [{"store_id": "S01", "name": "Koramangala", "city": "Bengaluru", "lat": 12.9, "lng": 77.6}]}).encode())
            if u.path == "/v1/keywords":
                return self._send(200, json.dumps({"keywords": [{"keyword": "protein bar", "monthly_searches": 92000}]}).encode())
            calls["search"] += 1
            calls["seq"] += 1
            if calls["seq"] == 1:
                return self._send(500, b'{"error":"internal"}')
            if calls["seq"] == 2:
                return self._send(200, b"{invalid-json")
            if calls["seq"] == 3:
                time.sleep(0.4)  # Trigger read_timeout=0.15s
                return self._send(200, b"{}")
            return self._send(
                200,
                json.dumps({
                    "store_id": "S01", "keyword": "protein bar", "day": "2026-11-01",
                    "page": 1, "total": 1, "has_next": False,
                    "results": [{"position": 1, "product_id": "P001", "title": "Peakfuel Bar", "brand": "Peakfuel", "price": 90, "mrp": 100, "in_stock": True, "sponsored": False}],
                }).encode(),
            )

    srv = ThreadingHTTPServer(("127.0.0.1", 0), FlakyServer)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    db_path = tmp_path / "flaky.db"
    try:
        c1 = QuickShelfCrawler(
            base_url=f"http://127.0.0.1:{srv.server_address[1]}",
            db_path=db_path,
            concurrency=1,
            rate_limit=100.0,
            max_attempts=5,
            read_timeout=0.15,
            days=["2026-11-01"],
        )
        r1 = asyncio.run(c1.run())
        assert r1["status"] == "complete"
        assert r1["pages_validated"] == 1
        assert calls["search"] == 4

        # Idempotent rerun: 0 additional /v1/search calls
        calls_before = calls["search"]
        c2 = QuickShelfCrawler(
            base_url=f"http://127.0.0.1:{srv.server_address[1]}",
            db_path=db_path,
            concurrency=1,
            rate_limit=100.0,
            days=["2026-11-01"],
        )
        r2 = asyncio.run(c2.run())
        assert r2["pending_at_start"] == 0
        assert calls["search"] == calls_before
    finally:
        srv.shutdown()


def test_ad_dependency_null_on_zero_and_matched_comparison(tmp_path: Path):
    db_path = tmp_path / "zero.db"
    conn = connect(db_path)
    init_db(conn)
    with transaction(conn):
        conn.execute("INSERT INTO stores VALUES ('S01', 'Koramangala', 'Bengaluru', 12.9, 77.6)")
        conn.execute("INSERT INTO keywords (keyword_id, keyword, monthly_searches) VALUES (1, 'matcha powder', 2400)")
        conn.execute("INSERT INTO crawl_tasks VALUES ('S01', 1, '2026-11-01', 'complete', 0, 1, 1, 1, 1, 1, NULL, '2026-11-01T00:00:00Z')")
        conn.execute("INSERT INTO crawl_tasks VALUES ('S01', 1, '2026-11-08', 'complete', 0, 1, 1, 1, 1, 1, NULL, '2026-11-08T00:00:00Z')")
    vis = get_visibility(conn)
    assert vis["total_visibility"] == 0.0
    assert vis["ad_dependency_pct"] is None
    comp = compare_periods(conn, period_a_start="2026-11-01", period_a_end="2026-11-07", period_b_start="2026-11-08", period_b_end="2026-11-14")
    assert comp["matched_pairs"] == 1
    assert comp["total_delta_pp"] == 0.0
    conn.close()


def test_llm_tool_calling_loop_with_mock_provider(tmp_path: Path, monkeypatch):
    db_path = tmp_path / "llm.db"
    conn = connect(db_path)
    init_db(conn)
    with transaction(conn):
        conn.execute("INSERT INTO stores VALUES ('S01', 'Koramangala', 'Bengaluru', 12.9, 77.6)")
        conn.execute("INSERT INTO keywords (keyword_id, keyword, monthly_searches) VALUES (1, 'protein bar', 92000)")
        conn.execute("INSERT INTO crawl_tasks VALUES ('S01', 1, '2026-11-01', 'complete', 1, 1, 1, 1, 1, 1, NULL, '2026-11-01T00:00:00Z')")
        conn.execute("INSERT INTO search_results VALUES ('S01', 1, '2026-11-01', 1, 'P001', 'Peakfuel Bar', 'Peakfuel', 90, 100, 1, 0, 1, '2026-11-01T00:00:00Z')")
    conn.close()

    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.setenv("LLM_API_KEY", "test-key-not-real")
    monkeypatch.setenv("DATABASE_PATH", str(db_path))

    async def fake_loop(provider, api_key, model, question, start_day, end_day, conn_ro, scope):
        from backend.app.ai.tools import TOOL_REGISTRY
        from backend.app.schemas.models import ToolTrace
        assert scope == {"keyword": "protein bar"}
        res = TOOL_REGISTRY["get_visibility"][1](conn_ro, scope)
        return f"Verified visibility is {res['total_visibility']}%.", [ToolTrace(tool="get_visibility", arguments={"keyword": "protein bar"}, result=res)]

    monkeypatch.setattr("backend.app.ai.assistant._run_llm_tool_loop", fake_loop)
    resp = asyncio.run(answer_question(AskRequest(question="How did we do on protein bar?", keyword="protein bar"), db_path=db_path))
    assert resp.provider == "gemini"
    assert resp.grounded is True
    assert len(resp.tool_traces) == 1
    assert "25.29%" in resp.answer

    async def ungrounded_loop(*args):
        return "An unsupported answer", []

    monkeypatch.setattr("backend.app.ai.assistant._run_llm_tool_loop", ungrounded_loop)
    resp = asyncio.run(answer_question(AskRequest(question="How visible were we on protein bar?"), db_path=db_path))
    assert resp.provider == "deterministic-fallback"
    assert resp.tool_traces
    assert "An unsupported answer" not in resp.answer
    store = asyncio.run(answer_question(AskRequest(question="How is Koramangala store performing?"), db_path=db_path))
    assert store.tool_traces[0].arguments["store_id"] == "S01"
    assert [row["store_id"] for row in store.tool_traces[0].result["stores"]] == ["S01"]


def test_provider_retry_status_timeout_and_budget(monkeypatch):
    import httpx
    import pytest

    from backend.app.ai.assistant import _post_with_retry

    delays = []

    async def sleep(delay):
        delays.append(delay)

    async def check(sequence, expected_status=200, budget=30):
        seen = []

        async def respond(request):
            step = sequence[len(seen)]
            seen.append(step)
            if step == "timeout":
                raise httpx.ReadTimeout("transient", request=request)
            if step == 429:
                return httpx.Response(step, headers={"Retry-After": "3"})
            return httpx.Response(step)

        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
            deadline = asyncio.get_running_loop().time() + budget
            if expected_status == 429:
                with pytest.raises(TimeoutError):
                    await _post_with_retry(client, "https://example.test", deadline)
            elif expected_status >= 400:
                with pytest.raises(httpx.HTTPStatusError) as exc:
                    await _post_with_retry(client, "https://example.test", deadline)
                assert exc.value.response.status_code == expected_status
            else:
                assert (await _post_with_retry(client, "https://example.test", deadline)).status_code == expected_status
        assert seen == sequence

    monkeypatch.setattr("backend.app.ai.assistant.asyncio.sleep", sleep)
    asyncio.run(check([500, "timeout", 200]))
    asyncio.run(check([429, 200]))
    asyncio.run(check([400], 400))
    asyncio.run(check([503, 503, 503], 503))
    asyncio.run(check([429], 429, budget=1))
    assert delays == [1, 2, 3, 1, 2]


def test_live_tool_scope_overrides_conflicting_provider_arguments(monkeypatch):
    from datetime import date

    import httpx

    from backend.app.ai.assistant import _interpret_dates, _run_llm_tool_loop
    from backend.app.ai.tools import TOOL_REGISTRY

    days = [date(2026, 11, day).isoformat() for day in range(1, 15)]
    request = AskRequest(question="How did we do on protein bar this week?")
    assert _interpret_dates(request.question, request, days) == ("2026-11-08", "2026-11-14")
    assert _interpret_dates("this week", AskRequest(question="this week", reporting_date=days[10]), days) == (days[4], days[10])
    assert _interpret_dates("visibility", AskRequest(question="visibility", end_day=days[10]), days) == (days[0], days[10])
    tool_call = {"functionCall": {"name": "get_visibility", "args": {
        "start_day": days[0], "end_day": days[13], "city": "Pune",
        "store_id": "S02", "keyword": "muesli",
    }}}
    parts = iter([[tool_call], [{"text": "The selected scope."}]])

    async def post(*args, **kwargs):
        return httpx.Response(200, json={"candidates": [{"content": {"parts": next(parts)}}]})

    monkeypatch.setattr("backend.app.ai.assistant._post_with_retry", post)
    monkeypatch.setitem(
        TOOL_REGISTRY,
        "get_visibility", ("visibility", lambda conn, args: {"scope": args}),
    )
    _, traces = asyncio.run(_run_llm_tool_loop(
        "gemini", "test-key", "test-model", request.question, days[7], days[13], None,
        {"city": "Bengaluru", "store_id": "S01", "keyword": "protein bar"},
    ))
    assert traces[0].arguments == {
        "start_day": days[7], "end_day": days[13], "city": "Bengaluru",
        "store_id": "S01", "keyword": "protein bar",
    }


def test_provider_final_turn_synthesizes_with_tools_disabled(monkeypatch):
    import httpx

    from backend.app.ai.assistant import _run_llm_tool_loop
    from backend.app.ai.tools import TOOL_REGISTRY

    calls = []
    tool_call = {"functionCall": {"name": "get_visibility", "args": {}}}

    async def post(*args, **kwargs):
        payload = kwargs["json"]
        calls.append(payload.get("toolConfig"))
        parts = [tool_call] if len(calls) < 4 else [
            {"thought": True, "text": "Internal note"},
            {"text": "## Findings\n\n| Brand | Visi"},
            {"text": "bility |\n| --- | ---: |\n| Peakfuel | 12% |"},
        ]
        return httpx.Response(200, json={"candidates": [{"content": {"parts": parts}}]})

    monkeypatch.setattr("backend.app.ai.assistant._post_with_retry", post)
    monkeypatch.setitem(TOOL_REGISTRY, "get_visibility", ("visibility", lambda conn, args: {"total_visibility": 12}))
    answer, traces = asyncio.run(_run_llm_tool_loop(
        "gemini", "test-key", "test-model", "What is the total visibility?", None, None, None, {},
    ))
    assert calls == [None, None, None, {"functionCallingConfig": {"mode": "NONE"}}]
    assert len(traces) == 3
    assert answer == "## Findings\n\n| Brand | Visibility |\n| --- | ---: |\n| Peakfuel | 12% |"


def test_top_movers_daily_drop_requires_consecutive_measured_days(monkeypatch):
    from backend.app.ai.tools import tool_get_top_movers

    monkeypatch.setattr("backend.app.analytics.engine.get_keyword_intelligence", lambda *args, **kw: [])
    daily = [
        {"day": "2026-11-01", "total_visibility": 40, "unweighted_coverage_pct": 100},
        {"day": "2026-11-02", "total_visibility": None, "unweighted_coverage_pct": 0},
        {"day": "2026-11-03", "total_visibility": 24, "unweighted_coverage_pct": 100},
        {"day": "2026-11-04", "total_visibility": 21, "unweighted_coverage_pct": 100},
        {"day": "2026-11-06", "total_visibility": 12, "unweighted_coverage_pct": 100},
    ]
    monkeypatch.setattr("backend.app.analytics.engine.get_trends", lambda *args, **kw: daily)
    drop = tool_get_top_movers(None, {})["largest_observed_daily_drop"]
    assert (drop["from_day"], drop["to_day"], drop["change_pp"]) == ("2026-11-03", "2026-11-04", -3)
