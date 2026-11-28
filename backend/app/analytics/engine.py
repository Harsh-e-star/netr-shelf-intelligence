"""Deterministic analytics engine shared by dashboard endpoints and AI tools."""

from __future__ import annotations

import math
import sqlite3
from collections import defaultdict
from datetime import date, timedelta
from typing import Any

from backend.app.validation.quality_engine import get_quality_summary

TARGET_BRAND = "Peakfuel"
RANK_WEIGHTS = {r: 1.0 / math.log2(r + 1) for r in range(1, 9)}
MAX_TOP8_WEIGHT = sum(RANK_WEIGHTS.values())


def _build_filter_sql(
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
    alias_ct: str = "ct",
    alias_s: str = "s",
    alias_k: str = "k",
) -> tuple[str, list[Any]]:
    clauses: list[str] = []
    params: list[Any] = []
    if start_day:
        clauses.append(f"{alias_ct}.day >= ?")
        params.append(start_day)
    if end_day:
        clauses.append(f"{alias_ct}.day <= ?")
        params.append(end_day)
    if city:
        clauses.append(f"{alias_s}.city = ?")
        params.append(city)
    if store_id:
        clauses.append(f"{alias_ct}.store_id = ?")
        params.append(store_id)
    if keyword:
        clauses.append(f"{alias_k}.keyword = ?")
        params.append(keyword)
    where_sql = (" AND " + " AND ".join(clauses)) if clauses else ""
    return where_sql, params


def get_metadata(conn: sqlite3.Connection) -> dict[str, Any]:
    stores = [dict(r) for r in conn.execute("SELECT store_id, name, city, lat, lng FROM stores ORDER BY store_id").fetchall()]
    keywords = [dict(r) for r in conn.execute("SELECT keyword_id, keyword, monthly_searches FROM keywords ORDER BY monthly_searches DESC").fetchall()]
    days = [r[0] for r in conn.execute("SELECT DISTINCT day FROM crawl_tasks ORDER BY day").fetchall()]
    cities = sorted({s["city"] for s in stores})
    return {"stores": stores, "keywords": keywords, "days": days, "cities": cities, "brand": TARGET_BRAND}


def _fetch_eligible_cells(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
    brand: str = TARGET_BRAND,
) -> tuple[list[dict[str, Any]], int, int]:
    """Return (eligible_cells_with_visibility, expected_count, expected_weight)."""
    where_sql, params = _build_filter_sql(
        start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
    )

    exp_row = conn.execute(
        f"""
        SELECT COUNT(*) AS cnt, COALESCE(SUM(k.monthly_searches), 0) AS w
        FROM crawl_tasks ct
        JOIN stores s ON s.store_id = ct.store_id
        JOIN keywords k ON k.keyword_id = ct.keyword_id
        WHERE 1=1 {where_sql}
        """,
        params,
    ).fetchone()
    expected_count = exp_row["cnt"] or 0
    expected_weight = exp_row["w"] or 0

    cell_rows = conn.execute(
        f"""
        SELECT ct.store_id, s.name AS store_name, s.city,
               ct.keyword_id, k.keyword, k.monthly_searches, ct.day, ct.total_expected
        FROM crawl_tasks ct
        JOIN stores s ON s.store_id = ct.store_id
        JOIN keywords k ON k.keyword_id = ct.keyword_id
        WHERE ct.first_screen_complete = 1 AND ct.identity_valid = 1
        {where_sql}
        ORDER BY ct.day, ct.store_id, k.keyword
        """,
        params,
    ).fetchall()

    res_rows = conn.execute(
        f"""
        SELECT sr.store_id, sr.keyword_id, sr.day, sr.position, sr.sponsored
        FROM search_results sr
        JOIN crawl_tasks ct
          ON ct.store_id = sr.store_id AND ct.keyword_id = sr.keyword_id AND ct.day = sr.day
        JOIN stores s ON s.store_id = ct.store_id
        JOIN keywords k ON k.keyword_id = ct.keyword_id
        WHERE ct.first_screen_complete = 1 AND ct.identity_valid = 1
          AND sr.position <= 8 AND sr.brand = ?
          {where_sql}
        """,
        [brand, *params],
    ).fetchall()

    weights_by_cell: dict[tuple[str, int, str], list[float]] = defaultdict(lambda: [0.0, 0.0])
    for r in res_rows:
        w = RANK_WEIGHTS.get(r["position"], 0.0)
        idx = 1 if r["sponsored"] else 0
        weights_by_cell[(r["store_id"], r["keyword_id"], r["day"])][idx] += w

    cells: list[dict[str, Any]] = []
    for c in cell_rows:
        org_w, spon_w = weights_by_cell[(c["store_id"], c["keyword_id"], c["day"])]
        org_vis = 100.0 * org_w / MAX_TOP8_WEIGHT
        spon_vis = 100.0 * spon_w / MAX_TOP8_WEIGHT
        cells.append(
            {
                "store_id": c["store_id"],
                "store_name": c["store_name"],
                "city": c["city"],
                "keyword_id": c["keyword_id"],
                "keyword": c["keyword"],
                "monthly_searches": c["monthly_searches"],
                "day": c["day"],
                "organic_visibility": org_vis,
                "sponsored_visibility": spon_vis,
                "total_visibility": org_vis + spon_vis,
            }
        )
    return cells, expected_count, expected_weight


def _aggregate_cells(cells: list[dict[str, Any]], expected_count: int, expected_weight: int) -> dict[str, Any]:
    eligible = len(cells)
    if eligible == 0:
        return {
            "total_visibility": None,
            "organic_visibility": None,
            "sponsored_visibility": None,
            "ad_dependency_pct": None,
            "eligible_observations": 0,
            "expected_observations": expected_count,
            "unweighted_coverage_pct": 0.0,
            "weighted_coverage_pct": 0.0,
        }

    total_w = sum(c["monthly_searches"] for c in cells)
    org = sum(c["organic_visibility"] * c["monthly_searches"] for c in cells) / total_w
    spon = sum(c["sponsored_visibility"] * c["monthly_searches"] for c in cells) / total_w
    tot = org + spon
    ad_dep = round(100.0 * spon / tot, 1) if tot > 0 else None
    return {
        "total_visibility": round(tot, 2),
        "organic_visibility": round(org, 2),
        "sponsored_visibility": round(spon, 2),
        "ad_dependency_pct": ad_dep,
        "eligible_observations": eligible,
        "expected_observations": expected_count,
        "unweighted_coverage_pct": round(100.0 * eligible / expected_count, 1) if expected_count else 0.0,
        "weighted_coverage_pct": round(100.0 * total_w / expected_weight, 1) if expected_weight else 0.0,
    }


def get_visibility(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
    brand: str = TARGET_BRAND,
) -> dict[str, Any]:
    cells, exp_cnt, exp_w = _fetch_eligible_cells(
        conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword, brand=brand
    )
    agg = _aggregate_cells(cells, exp_cnt, exp_w)
    return {
        "metric": "first_screen_rank_weighted_visibility",
        "brand": brand,
        "date_range": [start_day, end_day],
        "filters": {"city": city, "store_id": store_id, "keyword": keyword},
        **agg,
    }


def compare_periods(
    conn: sqlite3.Connection,
    *,
    period_a_start: str,
    period_a_end: str,
    period_b_start: str,
    period_b_end: str,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
    brand: str = TARGET_BRAND,
) -> dict[str, Any]:
    """Matched store-keyword comparison between Period A (baseline) and Period B (current)."""
    cells_a, _, _ = _fetch_eligible_cells(
        conn, start_day=period_a_start, end_day=period_a_end, city=city, store_id=store_id, keyword=keyword, brand=brand
    )
    cells_b, _, _ = _fetch_eligible_cells(
        conn, start_day=period_b_start, end_day=period_b_end, city=city, store_id=store_id, keyword=keyword, brand=brand
    )

    by_pair_a: dict[tuple[str, int], list[dict[str, Any]]] = defaultdict(list)
    by_pair_b: dict[tuple[str, int], list[dict[str, Any]]] = defaultdict(list)
    for c in cells_a:
        by_pair_a[(c["store_id"], c["keyword_id"])].append(c)
    for c in cells_b:
        by_pair_b[(c["store_id"], c["keyword_id"])].append(c)

    matched_keys = sorted(set(by_pair_a.keys()) & set(by_pair_b.keys()))
    if not matched_keys:
        return {
            "metric": "matched_period_comparison",
            "matched_pairs": 0,
            "period_a": [period_a_start, period_a_end],
            "period_b": [period_b_start, period_b_end],
            "total_delta_pp": None,
            "organic_delta_pp": None,
            "sponsored_delta_pp": None,
        }

    w_sum = 0.0
    a_org = a_spon = b_org = b_spon = 0.0
    for k in matched_keys:
        rows_a = by_pair_a[k]
        rows_b = by_pair_b[k]
        vol = float(rows_a[0]["monthly_searches"])
        w_sum += vol
        a_org += vol * (sum(r["organic_visibility"] for r in rows_a) / len(rows_a))
        a_spon += vol * (sum(r["sponsored_visibility"] for r in rows_a) / len(rows_a))
        b_org += vol * (sum(r["organic_visibility"] for r in rows_b) / len(rows_b))
        b_spon += vol * (sum(r["sponsored_visibility"] for r in rows_b) / len(rows_b))

    a_org_v = a_org / w_sum
    a_spon_v = a_spon / w_sum
    b_org_v = b_org / w_sum
    b_spon_v = b_spon / w_sum

    return {
        "metric": "matched_period_comparison",
        "matched_pairs": len(matched_keys),
        "period_a": [period_a_start, period_a_end],
        "period_b": [period_b_start, period_b_end],
        "period_a_total": round(a_org_v + a_spon_v, 2),
        "period_b_total": round(b_org_v + b_spon_v, 2),
        "total_delta_pp": round((b_org_v + b_spon_v) - (a_org_v + a_spon_v), 2),
        "organic_delta_pp": round(b_org_v - a_org_v, 2),
        "sponsored_delta_pp": round(b_spon_v - a_spon_v, 2),
    }


def get_trends(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
    brand: str = TARGET_BRAND,
) -> list[dict[str, Any]]:
    where_sql, params = _build_filter_sql(
        start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
    )
    all_days = [
        r[0]
        for r in conn.execute(
            f"""
            SELECT DISTINCT ct.day
            FROM crawl_tasks ct
            JOIN stores s ON s.store_id = ct.store_id
            JOIN keywords k ON k.keyword_id = ct.keyword_id
            WHERE 1=1 {where_sql}
            ORDER BY ct.day
            """,
            params,
        ).fetchall()
    ]
    cells, _, _ = _fetch_eligible_cells(
        conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword, brand=brand
    )
    by_day: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for c in cells:
        by_day[c["day"]].append(c)

    exp_by_day = {
        r["day"]: (r["cnt"], r["w"])
        for r in conn.execute(
            f"""
            SELECT ct.day, COUNT(*) AS cnt, COALESCE(SUM(k.monthly_searches), 0) AS w
            FROM crawl_tasks ct
            JOIN stores s ON s.store_id = ct.store_id
            JOIN keywords k ON k.keyword_id = ct.keyword_id
            WHERE 1=1 {where_sql}
            GROUP BY ct.day
            """,
            params,
        ).fetchall()
    }

    trend: list[dict[str, Any]] = []
    for d in all_days:
        exp_cnt, exp_w = exp_by_day.get(d, (0, 0))
        agg = _aggregate_cells(by_day.get(d, []), exp_cnt, exp_w)
        trend.append({"day": d, **agg})
    return trend


def get_stock_analytics(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
    brand: str = TARGET_BRAND,
) -> dict[str, Any]:
    """Deduplicate search-observed stock by (product_id, store_id, day) and flag conflicts."""
    where_sql, params = _build_filter_sql(
        start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
    )
    dedup_rows = conn.execute(
        f"""
        SELECT sr.product_id, MAX(sr.title) AS title, sr.store_id, s.name AS store_name, s.city, sr.day,
               MIN(sr.in_stock) AS min_stock, MAX(sr.in_stock) AS max_stock,
               COUNT(DISTINCT sr.keyword_id) AS kw_count
        FROM search_results sr
        JOIN crawl_tasks ct
          ON ct.store_id = sr.store_id AND ct.keyword_id = sr.keyword_id AND ct.day = sr.day
        JOIN stores s ON s.store_id = ct.store_id
        JOIN keywords k ON k.keyword_id = ct.keyword_id
        WHERE ct.first_screen_complete = 1 AND ct.identity_valid = 1
          AND sr.brand = ?
          {where_sql}
        GROUP BY sr.product_id, sr.store_id, sr.day
        ORDER BY sr.product_id, sr.store_id, sr.day
        """,
        [brand, *params],
    ).fetchall()

    conflicts = 0
    clean_obs = 0
    in_stock_obs = 0
    by_prod_store: dict[tuple[str, str], dict[str, Any]] = {}

    for r in dedup_rows:
        if r["min_stock"] != r["max_stock"]:
            conflicts += 1
            continue  # Excluded under conflict policy
        clean_obs += 1
        instock = int(r["min_stock"])
        in_stock_obs += instock
        key = (r["product_id"], r["store_id"])
        if key not in by_prod_store:
            by_prod_store[key] = {
                "product_id": r["product_id"],
                "title": r["title"],
                "store_id": r["store_id"],
                "store_name": r["store_name"],
                "city": r["city"],
                "days": [],
            }
        by_prod_store[key]["days"].append((r["day"], instock))

    issues = []
    for item in by_prod_store.values():
        days_sorted = sorted(item["days"], key=lambda x: x[0])
        oos_days = [d for d, st in days_sorted if st == 0]
        if len(oos_days) < 2:
            continue
        # Trailing consecutive OOS streak checking true calendar contiguity
        streak = 0
        prev_dt: date | None = None
        for d_str, st in reversed(days_sorted):
            if st != 0:
                break
            curr_dt = date.fromisoformat(d_str)
            if prev_dt is not None and (prev_dt - curr_dt).days != 1:
                break
            streak += 1
            prev_dt = curr_dt
        span_days = (date.fromisoformat(days_sorted[-1][0]) - date.fromisoformat(days_sorted[0][0])).days + 1
        missing_in_span = max(0, span_days - len(days_sorted))
        latest_status = "in_stock" if days_sorted[-1][1] == 1 else "out_of_stock"
        issues.append(
            {
                "product_id": item["product_id"],
                "title": item["title"],
                "store_id": item["store_id"],
                "store_name": item["store_name"],
                "city": item["city"],
                "observed_days": len(days_sorted),
                "missing_days_in_span": missing_in_span,
                "oos_days": len(oos_days),
                "oos_rate_pct": round(100.0 * len(oos_days) / len(days_sorted), 1),
                "first_oos_day": oos_days[0],
                "latest_oos_day": oos_days[-1],
                "consecutive_oos_days_at_end": streak,
                "latest_status": latest_status,
            }
        )
    issues.sort(key=lambda x: (-x["consecutive_oos_days_at_end"], -x["oos_days"], x["product_id"]))

    avail_pct = round(100.0 * in_stock_obs / clean_obs, 1) if clean_obs else None
    return {
        "label": "search-observed stock",
        "conflict_policy": "exclude_conflicting_product_store_day",
        "observed_availability_pct": avail_pct,
        "oos_rate_pct": round(100.0 - avail_pct, 1) if avail_pct is not None else None,
        "clean_observations": clean_obs,
        "stock_conflicts_excluded": conflicts,
        "issues": issues,
    }


def get_keyword_intelligence(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> list[dict[str, Any]]:
    cells, _, _ = _fetch_eligible_cells(
        conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword
    )
    if not cells:
        return []
    days = sorted({c["day"] for c in cells})
    mid = max(1, len(days) // 2)
    early_set = set(days[:mid])

    by_kw: dict[str, dict[str, Any]] = {}
    for c in cells:
        kw = c["keyword"]
        if kw not in by_kw:
            by_kw[kw] = {
                "keyword": kw,
                "monthly_searches": c["monthly_searches"],
                "all": [],
                "early": [],
                "late": [],
            }
        by_kw[kw]["all"].append(c)
        if c["day"] in early_set:
            by_kw[kw]["early"].append(c)
        else:
            by_kw[kw]["late"].append(c)

    # Top competitor per keyword
    where_sql, params = _build_filter_sql(start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword)
    comp_rows = conn.execute(
        f"""
        SELECT k.keyword, sr.brand, COUNT(*) AS slots
        FROM search_results sr
        JOIN crawl_tasks ct ON ct.store_id=sr.store_id AND ct.keyword_id=sr.keyword_id AND ct.day=sr.day
        JOIN stores s ON s.store_id=ct.store_id
        JOIN keywords k ON k.keyword_id=ct.keyword_id
        WHERE ct.first_screen_complete=1 AND ct.identity_valid=1
          AND sr.position <= 8 AND sr.brand != ? {where_sql}
        GROUP BY k.keyword, sr.brand
        ORDER BY k.keyword, slots DESC
        """,
        [TARGET_BRAND, *params],
    ).fetchall()
    top_comp: dict[str, str] = {}
    for r in comp_rows:
        if r["keyword"] not in top_comp:
            top_comp[r["keyword"]] = r["brand"]

    out = []
    for kw, d in by_kw.items():
        all_c = d["all"]
        org = sum(c["organic_visibility"] for c in all_c) / len(all_c)
        spon = sum(c["sponsored_visibility"] for c in all_c) / len(all_c)
        delta_pp = organic_delta_pp = None
        if d["early"] and d["late"]:
            e_tot = sum(c["total_visibility"] for c in d["early"]) / len(d["early"])
            l_tot = sum(c["total_visibility"] for c in d["late"]) / len(d["late"])
            delta_pp = round(l_tot - e_tot, 2)
            e_org = sum(c["organic_visibility"] for c in d["early"]) / len(d["early"])
            l_org = sum(c["organic_visibility"] for c in d["late"]) / len(d["late"])
            organic_delta_pp = round(l_org - e_org, 2)
        out.append(
            {
                "keyword": kw,
                "monthly_searches": d["monthly_searches"],
                "organic_visibility": round(org, 2),
                "sponsored_visibility": round(spon, 2),
                "total_visibility": round(org + spon, 2),
                "visibility_change_pp": delta_pp,
                "organic_change_pp": organic_delta_pp,
                "top_competitor": top_comp.get(kw),
                "observations": len(all_c),
            }
        )
    out.sort(key=lambda x: -x["monthly_searches"])
    return out


def get_competitor_intelligence(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> dict[str, Any]:
    where_sql, params = _build_filter_sql(start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword)
    days = [
        r[0]
        for r in conn.execute(
            f"""
            SELECT DISTINCT ct.day FROM crawl_tasks ct
            JOIN stores s ON s.store_id=ct.store_id JOIN keywords k ON k.keyword_id=ct.keyword_id
            WHERE ct.first_screen_complete=1 AND ct.identity_valid=1 {where_sql}
            ORDER BY ct.day
            """,
            params,
        ).fetchall()
    ]
    if not days:
        return {"brands": [], "movers": [], "matched_slot_changes": []}
    mid_day = days[max(0, len(days) // 2 - 1)]

    rows = conn.execute(
        f"""
        SELECT sr.brand, s.city, k.keyword, k.monthly_searches, ct.day, sr.position, sr.sponsored
        FROM search_results sr
        JOIN crawl_tasks ct ON ct.store_id=sr.store_id AND ct.keyword_id=sr.keyword_id AND ct.day=sr.day
        JOIN stores s ON s.store_id=ct.store_id
        JOIN keywords k ON k.keyword_id=ct.keyword_id
        WHERE ct.first_screen_complete=1 AND ct.identity_valid=1 AND sr.position <= 8 {where_sql}
        """,
        params,
    ).fetchall()

    # Cell count for normalization
    cell_w_total = conn.execute(
        f"""
        SELECT COALESCE(SUM(k.monthly_searches), 0)
        FROM crawl_tasks ct JOIN stores s ON s.store_id=ct.store_id JOIN keywords k ON k.keyword_id=ct.keyword_id
        WHERE ct.first_screen_complete=1 AND ct.identity_valid=1 {where_sql}
        """,
        params,
    ).fetchone()[0] or 1

    brand_org: dict[str, float] = defaultdict(float)
    brand_spon: dict[str, float] = defaultdict(float)
    mover_acc: dict[tuple[str, str, str, int], list[float]] = defaultdict(lambda: [0.0, 0.0])  # early_w, late_w

    for r in rows:
        rw = RANK_WEIGHTS.get(r["position"], 0.0) / MAX_TOP8_WEIGHT * 100.0 * r["monthly_searches"]
        if r["sponsored"]:
            brand_spon[r["brand"]] += rw
        else:
            brand_org[r["brand"]] += rw
        if r["brand"] != TARGET_BRAND:
            idx = 0 if r["day"] <= mid_day else 1
            mover_acc[(r["brand"], r["city"], r["keyword"], r["monthly_searches"])][idx] += (
                RANK_WEIGHTS.get(r["position"], 0.0) / MAX_TOP8_WEIGHT * 100.0
            )

    # Eligible (store_id, day) counts per (city, keyword) in each half for normalized mover comparison
    elig_rows = conn.execute(
        f"""
        SELECT s.city, k.keyword,
               SUM(CASE WHEN ct.day <= ? THEN 1 ELSE 0 END) AS early_cnt,
               SUM(CASE WHEN ct.day > ? THEN 1 ELSE 0 END) AS late_cnt
        FROM crawl_tasks ct
        JOIN stores s ON s.store_id=ct.store_id
        JOIN keywords k ON k.keyword_id=ct.keyword_id
        WHERE ct.first_screen_complete=1 AND ct.identity_valid=1 {where_sql}
        GROUP BY s.city, k.keyword
        """,
        [mid_day, mid_day, *params],
    ).fetchall()
    elig_map = {(r["city"], r["keyword"]): (r["early_cnt"] or 0, r["late_cnt"] or 0) for r in elig_rows}

    brands = []
    for b in sorted(set(brand_org.keys()) | set(brand_spon.keys())):
        o = round(brand_org[b] / cell_w_total, 2)
        sp = round(brand_spon[b] / cell_w_total, 2)
        brands.append({"brand": b, "organic_visibility": o, "sponsored_visibility": sp, "total_visibility": round(o + sp, 2)})
    brands.sort(key=lambda x: -x["total_visibility"])

    movers = []
    for (b, c, kw, vol), (ew, lw) in mover_acc.items():
        e_cnt, l_cnt = elig_map.get((c, kw), (0, 0))
        if e_cnt == 0 or l_cnt == 0:
            continue
        e_avg = ew / e_cnt
        l_avg = lw / l_cnt
        gain = l_avg - e_avg
        if gain > 0.5:
            movers.append(
                {
                    "brand": b,
                    "city": c,
                    "keyword": kw,
                    "monthly_searches": vol,
                    "early_vis_avg": round(e_avg, 2),
                    "late_vis_avg": round(l_avg, 2),
                    "vis_gain": round(gain, 2),
                }
            )
    movers.sort(key=lambda x: -(x["vis_gain"] * x["monthly_searches"]))
    latest = days[-1]
    previous = (date.fromisoformat(latest) - timedelta(days=1)).isoformat()
    slot_changes = _matched_slot_evidence(
        conn, previous, latest, city=city, store_id=store_id, keyword=keyword,
    ) if previous in days else []
    return {"brands": brands, "movers": movers[:15], "matched_slot_changes": slot_changes}


def get_store_performance(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> list[dict[str, Any]]:
    cells, _, _ = _fetch_eligible_cells(conn, start_day=start_day, end_day=end_day, city=city, store_id=store_id, keyword=keyword)
    stores = [dict(r) for r in conn.execute("SELECT store_id, name, city FROM stores ORDER BY store_id").fetchall()]
    by_s: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for c in cells:
        by_s[c["store_id"]].append(c)

    out = []
    for s in stores:
        if (city and s["city"] != city) or (store_id and s["store_id"] != store_id):
            continue
        sc = by_s.get(s["store_id"], [])
        if not sc:
            out.append({**s, "organic_visibility": None, "sponsored_visibility": None, "total_visibility": None, "observations": 0})
            continue
        w_sum = sum(c["monthly_searches"] for c in sc)
        org = sum(c["organic_visibility"] * c["monthly_searches"] for c in sc) / w_sum
        spon = sum(c["sponsored_visibility"] * c["monthly_searches"] for c in sc) / w_sum
        out.append(
            {
                **s,
                "organic_visibility": round(org, 2),
                "sponsored_visibility": round(spon, 2),
                "total_visibility": round(org + spon, 2),
                "observations": len(sc),
            }
        )
    return out


def _latest_day_briefing(
    conn: sqlite3.Connection, trends: list[dict[str, Any]], *, city: str | None,
    store_id: str | None, keyword: str | None,
) -> dict[str, Any] | None:
    latest = next((row for row in reversed(trends) if row["total_visibility"] is not None), None)
    if latest is None:
        return None
    day = latest["day"]
    previous = (date.fromisoformat(day) - timedelta(days=1)).isoformat()
    matched = None
    if any(row["day"] == previous and row["total_visibility"] is not None for row in trends):
        matched = compare_periods(
            conn, period_a_start=previous, period_a_end=previous, period_b_start=day, period_b_end=day,
            city=city, store_id=store_id, keyword=keyword,
        )
    return {
        "day": day, "total_visibility": latest["total_visibility"],
        "organic_visibility": latest["organic_visibility"], "sponsored_visibility": latest["sponsored_visibility"],
        "coverage_pct": latest["unweighted_coverage_pct"], "previous_day": previous,
        "comparison": matched if matched and matched["matched_pairs"] else None,
    }


def _matched_slot_evidence(
    conn: sqlite3.Connection, previous_day: str, latest_day: str, *,
    city: str | None, store_id: str | None, keyword: str | None,
) -> list[dict[str, Any]]:
    """Look for same-position changes within matched, validated first screens."""
    filters, params = _build_filter_sql(city=city, store_id=store_id, keyword=keyword)
    rows = conn.execute(
        f"""
        SELECT ct.store_id, ct.keyword_id, s.name AS store_name, s.city, k.keyword,
               k.monthly_searches, ct.day, sr.position, sr.sponsored, sr.brand
        FROM crawl_tasks ct
        JOIN crawl_tasks paired ON paired.store_id=ct.store_id AND paired.keyword_id=ct.keyword_id
          AND paired.day=CASE WHEN ct.day=? THEN ? ELSE ? END
          AND paired.first_screen_complete=1 AND paired.identity_valid=1
        JOIN stores s ON s.store_id=ct.store_id
        JOIN keywords k ON k.keyword_id=ct.keyword_id
        LEFT JOIN search_results sr ON sr.store_id=ct.store_id AND sr.keyword_id=ct.keyword_id
          AND sr.day=ct.day AND sr.position BETWEEN 1 AND 8
        WHERE ct.day IN (?, ?) AND ct.first_screen_complete=1 AND ct.identity_valid=1 {filters}
        """,
        [previous_day, latest_day, previous_day, previous_day, latest_day, *params],
    )
    pairs = defaultdict(lambda: {previous_day: {}, latest_day: {}})
    contexts = {}
    for row in rows:
        key = (row["store_id"], row["keyword_id"])
        contexts[key] = row
        if row["position"] is not None:
            pairs[key][row["day"]][row["position"]] = (row["brand"], bool(row["sponsored"]))

    evidence = []
    for key, days in pairs.items():
        before, after = days[previous_day], days[latest_day]
        def shares(slots: dict, brand: str) -> tuple[float, float]:
            return tuple(
                100 * sum(RANK_WEIGHTS[pos] for pos, owner in slots.items() if owner == (brand, paid)) / MAX_TOP8_WEIGHT
                for paid in (False, True)
            )

        old, new = shares(before, TARGET_BRAND), shares(after, TARGET_BRAND)
        if sum(new) >= sum(old):
            continue
        handovers = defaultdict(list)
        for pos, (brand, paid) in after.items():
            if brand != TARGET_BRAND and before.get(pos) == (TARGET_BRAND, paid):
                handovers[brand].append({"position": pos, "sponsored": paid})
        context = contexts[key]
        for brand, slots in handovers.items():
            old_comp, new_comp = shares(before, brand), shares(after, brand)
            if sum(new_comp) <= sum(old_comp):
                continue
            evidence.append({
                "brand": brand, "store_id": key[0], "store_name": context["store_name"],
                "city": context["city"], "keyword": context["keyword"], "monthly_searches": context["monthly_searches"],
                "previous_day": previous_day, "day": latest_day, "slots": sorted(slots, key=lambda slot: slot["position"]),
                "peakfuel_delta_pp": round(sum(new) - sum(old), 2),
                "peakfuel_organic_delta_pp": round(new[0] - old[0], 2),
                "peakfuel_sponsored_delta_pp": round(new[1] - old[1], 2),
                "competitor_organic_delta_pp": round(new_comp[0] - old_comp[0], 2),
                "competitor_sponsored_delta_pp": round(new_comp[1] - old_comp[1], 2),
            })
    return sorted(evidence, key=lambda row: (
        row["peakfuel_delta_pp"] * row["monthly_searches"], row["store_id"], row["keyword"], row["brand"],
    ))[:8]


def get_dashboard_summary(
    conn: sqlite3.Connection,
    *,
    start_day: str | None = None,
    end_day: str | None = None,
    city: str | None = None,
    store_id: str | None = None,
    keyword: str | None = None,
) -> dict[str, Any]:
    quality = get_quality_summary(conn)
    meta = get_metadata(conn)
    days = meta["days"]
    eff_start = start_day or (days[0] if days else None)
    eff_end = end_day or (days[-1] if days else None)

    visibility = get_visibility(conn, start_day=eff_start, end_day=eff_end, city=city, store_id=store_id, keyword=keyword)
    trends = get_trends(conn, start_day=eff_start, end_day=eff_end, city=city, store_id=store_id, keyword=keyword)
    stock = get_stock_analytics(conn, start_day=eff_start, end_day=eff_end, city=city, store_id=store_id, keyword=keyword)
    keywords = get_keyword_intelligence(conn, start_day=eff_start, end_day=eff_end, city=city, store_id=store_id, keyword=keyword)
    competitors = get_competitor_intelligence(conn, start_day=eff_start, end_day=eff_end, city=city, store_id=store_id, keyword=keyword)
    stores = get_store_performance(conn, start_day=eff_start, end_day=eff_end, city=city, store_id=store_id, keyword=keyword)

    latest_day = _latest_day_briefing(conn, trends, city=city, store_id=store_id, keyword=keyword)
    # Period comparison (first half vs second half of selected range)
    comparison = None
    if len(trends) >= 2:
        mid = len(trends) // 2
        comparison = compare_periods(
            conn,
            period_a_start=trends[0]["day"],
            period_a_end=trends[mid - 1]["day"],
            period_b_start=trends[mid]["day"],
            period_b_end=trends[-1]["day"],
            city=city,
            store_id=store_id,
            keyword=keyword,
        )

    # Priority Action Center: rank losses by volume * visibility drop
    actions = []
    for kw in keywords:
        chg = kw["visibility_change_pp"]
        if chg is not None and chg < -1.0:
            score = round(abs(chg) * (kw["monthly_searches"] / 1000.0) * (visibility["unweighted_coverage_pct"] / 100.0), 1)
            actions.append(
                {
                    "severity": "high" if score > 200 else "medium",
                    "impact_score": score,
                    "keyword": kw["keyword"],
                    "scope": city or "All Cities",
                    "change_pp": chg,
                    "evidence": f"{kw['keyword']} ({kw['monthly_searches']:,}/mo) shifted {chg:+.2f} pp; top competitor: {kw['top_competitor']}",
                    "recommended_action": f"Check stock first, then review organic and sponsored placements for '{kw['keyword']}'.",
                    "confidence": f"{visibility['unweighted_coverage_pct']}% first-screen coverage",
                }
            )
    for st in stock["issues"][:5]:
        if st["latest_status"] == "out_of_stock":
            actions.append(
                {
                    "severity": "high" if st["consecutive_oos_days_at_end"] >= 3 else "medium",
                    "impact_score": round(st["oos_days"] * 25.0, 1),
                    "keyword": st["title"],
                    "scope": f"{st['store_id']} ({st['store_name']}, {st['city']})",
                    "change_pp": None,
                    "evidence": f"{st['product_id']} OOS for {st['oos_days']}/{st['observed_days']} observed days (since {st['first_oos_day']}).",
                    "recommended_action": f"Replenish {st['product_id']} at dark store {st['store_id']} ({st['store_name']}).",
                    "confidence": "Search-observed stock (deduplicated)",
                }
            )
    actions.sort(key=lambda x: -x["impact_score"])

    # Deterministic Morning Briefing
    briefing = {
        "latest_measured_day": latest_day,
        "headline": (
            f"Peakfuel averaged {visibility['total_visibility']}% first-screen rank-weighted visibility "
            f"({visibility['organic_visibility']}% organic, {visibility['sponsored_visibility']}% sponsored) "
            f"across {eff_start} to {eff_end}."
            if visibility["total_visibility"] is not None
            else "No eligible first-screen observations for the selected filters."
        ),
        "movement": (
            f"Matched comparison ({comparison['matched_pairs']} store-keyword pairs): "
            f"{comparison['total_delta_pp']:+.2f} pp total "
            f"({comparison['organic_delta_pp']:+.2f} pp organic, {comparison['sponsored_delta_pp']:+.2f} pp sponsored)."
            if comparison and comparison["total_delta_pp"] is not None
            else "Insufficient history for period comparison."
        ),
        "top_loss": actions[0]["evidence"] if actions else "No major visibility losses detected in this slice.",
        "stock_note": (
            f"Search-observed stock availability is {stock['observed_availability_pct']}% "
            f"({len(stock['issues'])} repeated OOS product-store pairs; {stock['stock_conflicts_excluded']} conflicts excluded)."
            if stock["observed_availability_pct"] is not None
            else "No stock observations in this slice."
        ),
        "caveat": (
            f"Data quality is '{quality['quality_state']}': {quality['unweighted_first_screen_coverage_pct']}% first-screen coverage, "
            f"{quality['partial_searches']} partial searches (pages 2-3 failed), {quality['quarantined_responses']} quarantined."
        ),
    }

    return {
        "reporting_date": eff_end,
        "date_range": [eff_start, eff_end],
        "filters": {"city": city, "store_id": store_id, "keyword": keyword},
        "metadata": meta,
        "quality": quality,
        "briefing": briefing,
        "kpis": {
            **visibility,
            "comparison": comparison,
            "observed_stock_availability_pct": stock["observed_availability_pct"],
        },
        "trends": trends,
        "priority_actions": actions[:10],
        "keywords": keywords,
        "competitors": competitors,
        "stock": stock,
        "stores": stores,
    }
