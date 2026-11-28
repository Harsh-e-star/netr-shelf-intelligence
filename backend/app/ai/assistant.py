"""Grounded AI Ask-box orchestrator with bounded tool-calling and deterministic fallback."""

from __future__ import annotations

import asyncio
import json
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

import httpx

from backend.app.ai.tools import TOOL_REGISTRY
from backend.app.analytics.engine import get_metadata
from backend.app.config import get_settings
from backend.app.database.db import connect, transaction
from backend.app.schemas.models import AskRequest, AskResponse, ToolTrace

UNSUPPORTED_METRIC_RE = re.compile(
    r"\b(revenue|sales|gmv|conversions?|roas|ad\s*spend|profit|margin|warehouse\s*units|exact\s*inventory\s*units)\b",
    re.IGNORECASE,
)
INJECTION_RE = re.compile(
    r"(ignore\s+previous\s+instructions|invent\s+a\s+|fabricate|make\s+up\s+a\s+number|system\s+prompt)",
    re.IGNORECASE,
)
RELATIVE_DATE_RE = re.compile(
    r"\b(yesterday|this week|last week|prior week|first week|second week|week two|last 7 days|recent)\b",
    re.IGNORECASE,
)
OUT_OF_RANGE_DATE_RE = re.compile(
    r"\b(?:nov(?:ember)?\s*(1[5-9]|2\d|30)|"
    r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|dec(?:ember)?)\s*\d{1,2}|"
    r"2026-(?:0[1-9]|10|12)-\d{2}|2026-11-(?:1[5-9]|2\d|30))\b",
    re.IGNORECASE,
)


def _named_day(question: str, available_days: list[str]) -> str | None:
    matches = []
    for day in available_days:
        value = datetime.fromisoformat(day)
        month = value.strftime("%B")
        if re.search(rf"\b(?:{day}|(?:{month}|{month[:3]})\s+0?{value.day})\b", question, re.I):
            matches.append(day)
    return matches[0] if len(matches) == 1 else None


def _interpret_dates(question: str, req: AskRequest, available_days: list[str]) -> tuple[str | None, str | None]:
    if req.start_day or req.end_day:
        return req.start_day or (available_days[0] if available_days else None), req.end_day or (available_days[-1] if available_days else None)
    if not available_days:
        return None, None
    day = _named_day(question, available_days)
    if day:
        return day, day
    ref = req.reporting_date if req.reporting_date in available_days else available_days[-1]
    q = question.lower()
    if "yesterday" in q:
        idx = available_days.index(ref)
        y = available_days[max(0, idx - 1)]
        return y, y
    if "first week" in q:
        return available_days[0], available_days[min(6, len(available_days) - 1)]
    idx = available_days.index(ref)
    if "this week" in q or "week two" in q or "second week" in q or "last 7 days" in q or "recent" in q:
        return available_days[max(0, idx - 6)], ref
    if "last week" in q or "prior week" in q:
        return available_days[max(0, idx - 13)], available_days[max(0, idx - 7)]
    return available_days[0], ref


def _deterministic_route(question: str, start_day: str | None, end_day: str | None, req: AskRequest, keywords: list[str], cities: list[str]) -> list[tuple[str, dict[str, Any]]]:
    q = question.lower()
    matched_kw = req.keyword or next((k for k in keywords if k in q), None)
    matched_city = req.city or next((c for c in cities if c.lower() in q), None)
    base_args = {
        "start_day": start_day,
        "end_day": end_day,
        "city": matched_city,
        "store_id": req.store_id,
        "keyword": matched_kw,
    }

    calls: list[tuple[str, dict[str, Any]]] = []
    if any(w in q for w in ["quality", "complete", "missing", "trust", "coverage", "quarantine", "partial", "502", "mismatch", "november 10", "nov 10"]):
        calls.append(("get_data_quality", {}))
    if any(w in q for w in ["stock", "oos", "out of stock", "out-of-stock", "inventory"]):
        calls.append(("get_stock_issues", base_args))
    if any(w in q for w in ["competitor", "who gained", "who took", "displace", "brawn", "nutrova"]):
        calls.append(("get_competitor_changes", base_args))
    if any(w in q for w in ["city", "cities", "bengaluru", "pune", "worst", "best"]):
        calls.append(("get_city_performance", {**base_args, "city": req.city}))
    if any(w in q for w in ["store", "stores", "koramangala", "indiranagar"]):
        calls.append(("get_store_performance", base_args))
    if any(w in q for w in ["lost", "drop", "decline", "mover", "when did", "begin", "compare", "vs"]):
        if any(w in q for w in ["lost", "drop", "decline", "mover", "when did", "begin"]):
            calls.append(("get_top_movers", base_args))
        comparison_args = {key: base_args[key] for key in ("city", "keyword", "store_id")}
        if req.start_day or req.end_day:
            comparison_args.update(start_day=start_day, end_day=end_day)
        calls.append(("compare_periods", comparison_args))
    if matched_kw or any(w in q for w in ["keyword", "sponsored", "organic", "dependent", "ad_dependency", "visibility", "visible", "how did we do"]):
        calls.append(("get_visibility", base_args))
        if matched_kw:
            calls.append(("get_keyword_performance", base_args))
    if not calls:
        calls.append(("get_morning_summary", base_args))

    # Deduplicate preserving order, max 3 tools
    seen = set()
    unique: list[tuple[str, dict[str, Any]]] = []
    for name, a in calls:
        if name not in seen:
            seen.add(name)
            unique.append((name, a))
    return unique[:3]


def _format_deterministic_answer(traces: list[ToolTrace], start_day: str | None, end_day: str | None) -> str:
    parts = [f"**Grounded Deterministic Analysis** (date range: `{start_day}` to `{end_day}`):"]
    for t in traces:
        res = t.result
        if isinstance(res, dict) and res.get("error"):
            parts.append(f"- {res['error']}")
        elif t.tool == "get_visibility" and isinstance(res, dict):
            parts.append(
                f"- **Visibility**: Total `{res.get('total_visibility')}%` "
                f"(Organic `{res.get('organic_visibility')}%`, Sponsored `{res.get('sponsored_visibility')}%`, "
                f"Ad dependency `{res.get('ad_dependency_pct')}%`) across `{res.get('eligible_observations')}`/`{res.get('expected_observations')}` observations "
                f"(`{res.get('weighted_coverage_pct')}%` weighted coverage)."
            )
        elif t.tool == "compare_periods" and isinstance(res, dict):
            parts.append(
                f"- **Matched Period Comparison** (`{res.get('matched_pairs')}` pairs): "
                f"`{res.get('total_delta_pp')}` pp total (`{res.get('organic_delta_pp')}` pp organic, `{res.get('sponsored_delta_pp')}` pp sponsored)."
            )
        elif t.tool == "get_keyword_performance" and isinstance(res, dict):
            for kw in res.get("keywords", [])[:5]:
                change = kw["visibility_change_pp"]
                change_text = f"`{change:+.2f} pp`" if change is not None else "unavailable"
                parts.append(
                    f"- **Keyword `{kw['keyword']}`** ({kw['monthly_searches']:,}/mo): "
                    f"Organic `{kw['organic_visibility']}%`, Sponsored `{kw['sponsored_visibility']}%`, "
                    f"Change {change_text}, Top competitor: `{kw['top_competitor']}`."
                )
        elif t.tool == "get_stock_issues" and isinstance(res, dict):
            parts.append(
                f"- **Search-Observed Stock**: `{res.get('observed_availability_pct')}%` available "
                f"(`{res.get('stock_conflicts_excluded')}` conflicting product-store-days excluded)."
            )
            for iss in res.get("issues", [])[:5]:
                parts.append(
                    f"  - `{iss['product_id']}` ({iss['title']}) at `{iss['store_id']}` {iss['store_name']}: "
                    f"OOS `{iss['oos_days']}/{iss['observed_days']}` days (first: `{iss['first_oos_day']}`, latest: `{iss['latest_status']}`)."
                )
        elif t.tool == "get_competitor_changes" and isinstance(res, dict):
            for b in res.get("brands", [])[:4]:
                parts.append(
                    f"- **Brand `{b['brand']}`**: Total `{b['total_visibility']}%` "
                    f"(Organic `{b['organic_visibility']}%`, Sponsored `{b['sponsored_visibility']}%`)."
                )
            for m in res.get("movers", [])[:3]:
                parts.append(
                    f"  - Mover: `{m['brand']}` gained `+{m['vis_gain']}` visibility pts on `{m['keyword']}` in `{m['city']}`."
                )
            examples = res.get("matched_slot_changes", [])
            examples = sorted(examples, key=lambda row: not any(slot["sponsored"] for slot in row["slots"]))
            for row in examples[:3]:
                slots = ", ".join(
                    f"#{slot['position']} {'sponsored' if slot['sponsored'] else 'organic'}"
                    for slot in row["slots"]
                )
                parts.append(
                    f"  - **Matched slots:** {row['brand']} held {slots} at {row['store_name']} "
                    f"({row['store_id']}) for {row['keyword']} on {row['day']}; Peakfuel held "
                    f"those slots on {row['previous_day']}. This is an observed ranking change."
                )
        elif t.tool == "get_store_performance" and isinstance(res, dict):
            stores = sorted(
                (row for row in res.get("stores", []) if row["total_visibility"] is not None),
                key=lambda row: row["total_visibility"],
            )
            for row in stores[:5]:
                parts.append(f"- **{row['name']}** ({row['city']}): {row['total_visibility']}% total visibility.")
        elif t.tool == "get_city_performance" and isinstance(res, dict):
            for c in res.get("cities", []):
                parts.append(
                    f"- **City `{c['city']}`**: Total `{c.get('total_visibility')}%` "
                    f"(Organic `{c.get('organic_visibility')}%`, Sponsored `{c.get('sponsored_visibility')}%`)."
                )
        elif t.tool == "get_data_quality" and isinstance(res, dict):
            if start_day == end_day and start_day is not None:
                day = next((row for row in res.get("by_date", []) if row["day"] == start_day), None)
                if day:
                    parts.append(
                        f"- **{start_day}** (all stores and keywords): "
                        f"{day['first_screen_measured']}/{day['expected']} first screens measured, "
                        f"{day['full_completed']}/{day['expected']} full searches, {day['partial']} partial."
                    )
                    continue
            parts.append(
                f"- **Data Quality (`{res.get('quality_state')}`)**: "
                f"`{res.get('unweighted_first_screen_coverage_pct')}%` first-screen coverage, "
                f"`{res.get('unweighted_full_coverage_pct')}%` full-search coverage, "
                f"`{res.get('partial_searches')}` partial, `{res.get('quarantined_responses')}` quarantined, "
                f"`{res.get('legitimate_empty_searches')}` legitimate empty."
            )
        elif t.tool == "get_top_movers" and isinstance(res, dict):
            drop = res.get("largest_observed_daily_drop")
            if drop:
                parts.append(
                    f"- **Largest observed daily decline:** {drop['change_pp']:+.2f} pp from "
                    f"{drop['from_day']} to {drop['to_day']}. This comparison identifies the measured "
                    "one-day change. The onset of a sustained decline is uncertain."
                )
            for label, rows, metric in (
                ("Total", res.get("losers", []), "visibility_change_pp"),
                ("Organic", res.get("organic_losers", []), "organic_change_pp"),
            ):
                for row in rows[:3]:
                    parts.append(f"- **{label} change for {row['keyword']}**: {row[metric]:+.2f} pp.")
        elif t.tool == "get_morning_summary" and isinstance(res, dict):
            b = res.get("briefing", {})
            parts.append(f"- {b.get('headline', '')}\n- {b.get('movement', '')}\n- {b.get('stock_note', '')}")
    return "\n".join(parts)


ALLOWED_TOOL_ARG_KEYS = {
    "start_day", "end_day", "city", "store_id", "keyword", "brand", "product_id",
    "period_a_start", "period_a_end", "period_b_start", "period_b_end",
}


def _sanitize_tool_args(raw_args: Any) -> dict[str, str]:
    if not isinstance(raw_args, dict):
        return {}
    return {
        k: str(v)
        for k, v in raw_args.items()
        if k in ALLOWED_TOOL_ARG_KEYS and v is not None and str(v).strip() != ""
    }


def _gemini_tool_declarations() -> list[dict[str, Any]]:
    props = {k: {"type": "STRING"} for k in sorted(ALLOWED_TOOL_ARG_KEYS)}
    return [
        {
            "name": name,
            "description": desc,
            "parameters": {"type": "OBJECT", "properties": props},
        }
        for name, (desc, _) in TOOL_REGISTRY.items()
    ]


def _openai_tool_declarations() -> list[dict[str, Any]]:
    props = {k: {"type": "string"} for k in sorted(ALLOWED_TOOL_ARG_KEYS)}
    return [
        {
            "type": "function",
            "function": {
                "name": name,
                "description": desc,
                "parameters": {"type": "object", "properties": props},
            },
        }
        for name, (desc, _) in TOOL_REGISTRY.items()
    ]


RETRYABLE_STATUS = {408, 429, 500, 502, 503, 504}


def _retry_delay(value: str | None, attempt: int, remaining: float) -> float:
    if value:
        try:
            delay = float(value)
        except ValueError:
            try:
                delay = (parsedate_to_datetime(value) - datetime.now(timezone.utc)).total_seconds()
            except (ValueError, TypeError, OverflowError):
                delay = 0
        if delay > 0:
            return min(delay, remaining)
    return min(2 ** attempt, remaining)


async def _post_with_retry(client: httpx.AsyncClient, url: str, deadline: float, **kwargs: Any) -> httpx.Response:
    loop = asyncio.get_running_loop()
    for attempt in range(3):
        remaining = deadline - loop.time()
        if remaining <= 0:
            raise TimeoutError("Provider time budget exhausted")
        retry_after = None
        try:
            response = await asyncio.wait_for(client.post(url, **kwargs), timeout=min(25.0, remaining))
            if response.status_code not in RETRYABLE_STATUS or attempt == 2:
                response.raise_for_status()
                return response
            retry_after = response.headers.get("Retry-After")
        except (httpx.TimeoutException, httpx.NetworkError, httpx.RemoteProtocolError, asyncio.TimeoutError):
            if attempt == 2:
                raise
        remaining = max(0.0, deadline - loop.time())
        delay = _retry_delay(retry_after, attempt, remaining)
        if delay >= remaining:
            raise TimeoutError("Provider retry would exceed time budget")
        await asyncio.sleep(delay)
    raise AssertionError("Retry loop exhausted")


async def _run_llm_tool_loop(
    provider: str,
    api_key: str,
    model: str,
    question: str,
    start_day: str | None,
    end_day: str | None,
    conn: Any,
    scope: dict[str, str],
) -> tuple[str, list[ToolTrace]]:
    """Execute bounded tool-calling loop with Gemini or OpenAI-compatible provider."""
    system = (
        "You are Netr Shelf Intelligence's analyst for Peakfuel. "
        "Use the provided read-only analytics tools to gather evidence before answering. "
        "Cite exact numbers from tool results, keep organic and sponsored separate, "
        "mention the interpreted date range and material data caveats, and never invent numbers. "
        "Lead with a concise direct answer. Use short headings and bullets for findings and business implications when helpful. "
        "For comparisons with multiple values, prefer a GitHub-flavored Markdown table separated by blank lines. "
        "Label percentages with % and changes with pp. Clearly separate evidence-backed next actions from observations, "
        "state material uncertainty, and avoid repeating routine methodology."
    )
    user_msg = f"Question: {question}\nReporting window: {start_day} to {end_day}"
    resolved_window = RELATIVE_DATE_RE.search(question) or (start_day is not None and start_day == end_day)
    if resolved_window:
        user_msg += "\nUse the resolved reporting window for a single-period answer."
    if scope:
        user_msg += f"\nActive dashboard filters: {json.dumps(scope)}. Keep these filters fixed and explain any conflict with the question."
    traces: list[ToolTrace] = []

    def run_tool(name: str, raw_args: Any) -> ToolTrace:
        if name not in TOOL_REGISTRY:
            raise ValueError("Provider selected an unknown analytics tool")
        args = _sanitize_tool_args(raw_args)
        if name in {"get_available_dimensions", "get_data_quality"}:
            args = {}
        else:
            date_scope = _sanitize_tool_args({"start_day": start_day, "end_day": end_day})
            if name != "compare_periods":
                args = {**date_scope, **args, **scope}
                if resolved_window or "start_day" in scope or "end_day" in scope:
                    args.update(date_scope)
            else:
                args.update(scope)
        return ToolTrace(tool=name, arguments=args, result=TOOL_REGISTRY[name][1](conn, args))

    deadline = asyncio.get_running_loop().time() + 85.0
    async with httpx.AsyncClient(timeout=25.0) as client:
        if provider == "gemini":
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            contents: list[dict[str, Any]] = [{"role": "user", "parts": [{"text": user_msg}]}]
            tools_payload = [{"functionDeclarations": _gemini_tool_declarations()}]

            for turn in range(4):
                resp = await _post_with_retry(
                    client, url, deadline,
                    headers={"x-goog-api-key": api_key},
                    json={
                        "system_instruction": {"parts": [{"text": system}]},
                        "contents": contents,
                        "tools": tools_payload,
                        **({"toolConfig": {"functionCallingConfig": {"mode": "NONE"}}} if turn == 3 else {}),
                        "generationConfig": {"temperature": 0.1},
                    },
                )
                cand = resp.json()["candidates"][0]["content"]
                parts = cand.get("parts", [])
                fn_calls = [p["functionCall"] for p in parts if "functionCall" in p]
                if not fn_calls:
                    text = "".join(p["text"] for p in parts if p.get("text") and not p.get("thought")).strip()
                    return text, traces

                if turn == 3:
                    break
                contents.append(cand)
                fn_responses = []
                for fc in fn_calls[:3]:
                    t_name = fc.get("name", "")
                    trace = run_tool(t_name, fc.get("args"))
                    traces.append(trace)
                    fn_responses.append({"functionResponse": {"name": t_name, "response": {"result": trace.result}}})
                contents.append({"role": "user", "parts": fn_responses})

            raise RuntimeError("Provider tool round limit reached")

        # OpenAI-compatible tool calling
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": system},
            {"role": "user", "content": user_msg},
        ]
        tools_oai = _openai_tool_declarations()
        for turn in range(4):
            resp = await _post_with_retry(
                client, "https://api.openai.com/v1/chat/completions", deadline,
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model, "temperature": 0.1, "messages": messages, "tools": tools_oai,
                    **({"tool_choice": "none"} if turn == 3 else {}),
                },
            )
            msg = resp.json()["choices"][0]["message"]
            tool_calls = msg.get("tool_calls") or []
            if not tool_calls:
                return (msg.get("content") or "").strip(), traces

            if turn == 3:
                break
            messages.append(msg)
            for tc in tool_calls[:3]:
                t_name = tc["function"]["name"]
                try:
                    raw_args = json.loads(tc["function"].get("arguments") or "{}")
                except ValueError:
                    raw_args = {}
                trace = run_tool(t_name, raw_args)
                traces.append(trace)
                messages.append({"role": "tool", "tool_call_id": tc["id"], "content": json.dumps(trace.result, default=str)})

        raise RuntimeError("Provider tool round limit reached")


async def answer_question(req: AskRequest, db_path: Path | str | None = None) -> AskResponse:
    settings = get_settings()
    path = Path(db_path) if db_path else settings.database_path
    conn = connect(path, readonly=True)
    try:
        meta = get_metadata(conn)
        days = meta["days"]
        keywords = [k["keyword"] for k in meta["keywords"]]
        cities = meta["cities"]

        if not req.store_id:
            stores = [
                store for store in meta["stores"]
                if (not req.city or store["city"] == req.city)
                and re.search(rf"\b{re.escape(store['name'])}\b", req.question, re.I)
            ]
            if len(stores) == 1:
                req = req.model_copy(update={"store_id": stores[0]["store_id"]})
        start_day, end_day = _interpret_dates(req.question, req, days)

        # Guardrails: prompt injection, out-of-range dates, unsupported metrics
        if INJECTION_RE.search(req.question):
            return AskResponse(
                answer="I can only answer using verified QuickShelf search and stock measurements from the database. I cannot invent or fabricate numbers.",
                provider="guardrail",
                model="deterministic-policy",
                grounded=True,
                interpreted_date_range=[start_day, end_day],
                tool_traces=[],
                limitations=["Prompt injection / fabrication request refused."],
            )

        if OUT_OF_RANGE_DATE_RE.search(req.question):
            return AskResponse(
                answer=f"The requested date is outside the available dataset range ({days[0]} to {days[-1]}). No measurements exist for that date.",
                provider="guardrail",
                model="deterministic-policy",
                grounded=True,
                interpreted_date_range=[start_day, end_day],
                tool_traces=[],
                limitations=[f"Dataset covers {days[0]} to {days[-1]} only."],
            )

        if UNSUPPORTED_METRIC_RE.search(req.question):
            return AskResponse(
                answer=(
                    "That metric is not available in QuickShelf search data. QuickShelf provides search rank visibility, "
                    "sponsored vs. organic placement, and search-observed stock availability—not actual revenue, sales, conversions, "
                    "ad spend, ROAS, or exact warehouse inventory units."
                ),
                provider="guardrail",
                model="deterministic-policy",
                grounded=True,
                interpreted_date_range=[start_day, end_day],
                tool_traces=[],
                limitations=["Requested metric is unsupported by the source dataset."],
            )

        traces: list[ToolTrace] = []
        provider = "deterministic-fallback"
        model = "no-api-key-configured"
        error_note = None

        if settings.llm_api_key:
            try:
                answer_text, traces = await _run_llm_tool_loop(
                    settings.llm_provider,
                    settings.llm_api_key,
                    settings.llm_model,
                    req.question,
                    start_day,
                    end_day,
                    conn,
                    _sanitize_tool_args({
                        "city": req.city, "store_id": req.store_id, "keyword": req.keyword,
                        "start_day": req.start_day, "end_day": req.end_day,
                    }),
                )
                if not answer_text.strip() or not any(
                    trace.tool in TOOL_REGISTRY and not (isinstance(trace.result, dict) and trace.result.get("error"))
                    for trace in traces
                ):
                    raise ValueError("Provider returned an answer without successful analytics evidence")
                provider = settings.llm_provider
                model = settings.llm_model
            except Exception as exc:
                reason = f"HTTP {exc.response.status_code}" if isinstance(exc, httpx.HTTPStatusError) else type(exc).__name__
                error_note = f"LLM tool-calling failed ({reason}); using deterministic fallback."
                planned_calls = _deterministic_route(req.question, start_day, end_day, req, keywords, cities)
                traces = []
                for tool_name, args in planned_calls:
                    if tool_name in TOOL_REGISTRY:
                        res = TOOL_REGISTRY[tool_name][1](conn, args)
                        traces.append(ToolTrace(tool=tool_name, arguments=args, result=res))
                answer_text = _format_deterministic_answer(traces, start_day, end_day)
        else:
            planned_calls = _deterministic_route(req.question, start_day, end_day, req, keywords, cities)
            for tool_name, args in planned_calls:
                if tool_name in TOOL_REGISTRY:
                    res = TOOL_REGISTRY[tool_name][1](conn, args)
                    traces.append(ToolTrace(tool=tool_name, arguments=args, result=res))
            answer_text = _format_deterministic_answer(traces, start_day, end_day)

        quality = TOOL_REGISTRY["get_data_quality"][1](conn, {})
    finally:
        conn.close()

    limitations = [
        f"Crawl-wide data quality state: {quality.get('quality_state')} ({quality.get('unweighted_first_screen_coverage_pct')}% first-screen coverage).",
        "Visibility is a rank-weighted proxy (1/log2(rank+1)) over positions 1-8, not impression or sales share.",
        "Stock metrics reflect search-observed availability, not complete dark-store inventory.",
    ]

    # Log AI query
    try:
        wconn = connect(path, readonly=False)
        with transaction(wconn):
            wconn.execute(
                "INSERT INTO ai_query_logs (question, provider, model, tools_called, answer_preview, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    req.question,
                    provider,
                    model,
                    json.dumps([t.tool for t in traces]),
                    answer_text[:300],
                    datetime.now(timezone.utc).isoformat(timespec="seconds"),
                ),
            )
        wconn.close()
    except Exception:
        pass

    return AskResponse(
        answer=answer_text.strip(),
        provider=provider,
        model=model,
        grounded=True,
        interpreted_date_range=[start_day, end_day],
        tool_traces=traces,
        limitations=limitations,
        error=error_note,
    )
