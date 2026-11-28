"""Twelve typed, read-only deterministic analytics tools for the AI Ask-box."""

from __future__ import annotations

import sqlite3
from datetime import date
from typing import Any, Callable

from backend.app.analytics import engine
from backend.app.validation.quality_engine import get_quality_summary


def tool_get_visibility(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    return engine.get_visibility(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
        brand=args.get("brand", engine.TARGET_BRAND),
    )


def tool_compare_periods(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    periods = {
        "period_a_start": args.get("period_a_start", "2026-11-01"),
        "period_a_end": args.get("period_a_end", "2026-11-07"),
        "period_b_start": args.get("period_b_start", "2026-11-08"),
        "period_b_end": args.get("period_b_end", "2026-11-14"),
    }
    for period in ("a", "b"):
        start, end = f"period_{period}_start", f"period_{period}_end"
        periods[start] = max(periods[start], args.get("start_day") or periods[start])
        periods[end] = min(periods[end], args.get("end_day") or periods[end])
        if periods[start] > periods[end]:
            return {"error": "Both comparison periods must overlap the selected dashboard dates."}
    return engine.compare_periods(
        conn,
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
        brand=args.get("brand", engine.TARGET_BRAND),
        **periods,
    )


def tool_get_keyword_performance(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    rows = engine.get_keyword_intelligence(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
    )
    return {"metric": "keyword_performance", "count": len(rows), "keywords": rows}


def tool_get_store_performance(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    rows = engine.get_store_performance(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
    )
    return {"metric": "store_performance", "count": len(rows), "stores": rows}


def tool_get_city_performance(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    meta = engine.get_metadata(conn)
    cities = []
    for c in meta["cities"]:
        if args.get("city") and c != args["city"]:
            continue
        if args.get("store_id") and not any(store["store_id"] == args["store_id"] and store["city"] == c for store in meta["stores"]):
            continue
        vis = engine.get_visibility(
            conn,
            start_day=args.get("start_day"),
            end_day=args.get("end_day"),
            city=c,
            store_id=args.get("store_id"),
            keyword=args.get("keyword"),
        )
        cities.append({"city": c, **vis})
    return {"metric": "city_performance", "cities": cities}


def tool_get_competitor_changes(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    return engine.get_competitor_intelligence(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
    )


def tool_get_stock_issues(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    return engine.get_stock_analytics(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
    )


def tool_get_product_history(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    pid = args.get("product_id", "")
    where, params = engine._build_filter_sql(**{key: args.get(key) for key in ("start_day", "end_day", "city", "store_id", "keyword")})
    rows = conn.execute(
        f"""
        SELECT sr.day, sr.store_id, s.name AS store_name, s.city, sr.position,
               sr.price, sr.mrp, sr.in_stock, sr.sponsored, k.keyword
        FROM search_results sr
        JOIN crawl_tasks ct ON ct.store_id=sr.store_id AND ct.keyword_id=sr.keyword_id AND ct.day=sr.day
        JOIN stores s ON s.store_id=sr.store_id
        JOIN keywords k ON k.keyword_id=sr.keyword_id
        WHERE ct.first_screen_complete=1 AND ct.identity_valid=1 AND sr.product_id = ? {where}
        ORDER BY sr.day, sr.store_id
        LIMIT 100
        """,
        [pid, *params],
    ).fetchall()
    return {"metric": "product_history", "product_id": pid, "observations": [dict(r) for r in rows]}


def tool_get_top_movers(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    rows = engine.get_keyword_intelligence(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
    )
    movers = sorted(
        [r for r in rows if r["visibility_change_pp"] is not None],
        key=lambda x: x["visibility_change_pp"],
    )
    organic_losers = sorted(
        (row for row in movers if row["organic_change_pp"] < 0),
        key=lambda row: row["organic_change_pp"],
    )
    daily = engine.get_trends(conn, **{
        key: args.get(key) for key in ("start_day", "end_day", "city", "store_id", "keyword")
    })
    drops = []
    for before, after in zip(daily, daily[1:]):
        if (date.fromisoformat(after["day"]) - date.fromisoformat(before["day"])).days != 1:
            continue
        first, second = before["total_visibility"], after["total_visibility"]
        if first is not None and second is not None and second < first:
            drops.append({
                "from_day": before["day"], "to_day": after["day"],
                "from_visibility_pct": first, "to_visibility_pct": second,
                "change_pp": round(second - first, 2),
                "from_coverage_pct": before["unweighted_coverage_pct"],
                "to_coverage_pct": after["unweighted_coverage_pct"],
            })
    return {
        "metric": "top_movers",
        "largest_observed_daily_drop": min(drops, key=lambda row: row["change_pp"], default=None),
        "losers": [row for row in movers if row["visibility_change_pp"] < 0][:5],
        "gainers": [row for row in reversed(movers) if row["visibility_change_pp"] > 0][:5],
        "organic_losers": organic_losers[:5],
    }


def tool_get_data_quality(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    return get_quality_summary(conn)


def tool_get_morning_summary(conn: sqlite3.Connection, args: dict[str, Any]) -> dict[str, Any]:
    dash = engine.get_dashboard_summary(
        conn,
        start_day=args.get("start_day"),
        end_day=args.get("end_day"),
        city=args.get("city"),
        store_id=args.get("store_id"),
        keyword=args.get("keyword"),
    )
    return {"briefing": dash["briefing"], "kpis": dash["kpis"], "priority_actions": dash["priority_actions"][:5]}


def tool_get_available_dimensions(conn: sqlite3.Connection, _args: dict[str, Any]) -> dict[str, Any]:
    return engine.get_metadata(conn)


TOOL_REGISTRY: dict[str, tuple[str, Callable[[sqlite3.Connection, dict[str, Any]], dict[str, Any]]]] = {
    "get_visibility": ("Use for Peakfuel visibility in one period, including yesterday or one keyword. Returns organic, sponsored, total, ad dependency and measurement counts.", tool_get_visibility),
    "compare_periods": ("Compare matched store-keyword visibility between two date ranges in percentage points.", tool_compare_periods),
    "get_keyword_performance": ("List keyword details for keyword comparisons, change, search volume, or competitor context. For a single visibility scope use get_visibility.", tool_get_keyword_performance),
    "get_store_performance": ("List store-level rank-weighted visibility.", tool_get_store_performance),
    "get_city_performance": ("Compare city-level rank-weighted visibility.", tool_get_city_performance),
    "get_competitor_changes": ("Show brand visibility shares, competitor gains and matched organic or sponsored first-screen slot changes by date, store and keyword.", tool_get_competitor_changes),
    "get_stock_issues": ("Show deduplicated search-observed out-of-stock issues by product and store.", tool_get_stock_issues),
    "get_product_history": ("Fetch daily rank and stock history for a specific product_id.", tool_get_product_history),
    "get_top_movers": ("Identify biggest visibility gainers and losers across keywords. For organic declines use organic_losers ranked by organic_change_pp. For timing use largest_observed_daily_drop, which identifies an observed change, without inferring sustained onset or cause.", tool_get_top_movers),
    "get_data_quality": ("Report crawl-wide measurement coverage and per-day counts. For a specific date use the corresponding by_date row.", tool_get_data_quality),
    "get_morning_summary": ("Return an executive briefing with KPIs and actions when asked for a multi-metric summary or recommended actions.", tool_get_morning_summary),
    "get_available_dimensions": ("List available stores, cities, keywords, and date range.", tool_get_available_dimensions),
}
