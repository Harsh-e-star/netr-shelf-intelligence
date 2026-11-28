"""First-class Data Quality Engine for QuickShelf."""

from __future__ import annotations

import sqlite3
from typing import Any


def get_quality_summary(conn: sqlite3.Connection) -> dict[str, Any]:
    """Compute comprehensive unweighted & search-volume-weighted coverage and quality diagnostics."""
    totals = conn.execute(
        """
        SELECT COUNT(*) AS total_tasks,
               SUM(CASE WHEN first_screen_complete = 1 AND identity_valid = 1 THEN 1 ELSE 0 END) AS first_screen_measured,
               SUM(CASE WHEN full_search_complete = 1 AND identity_valid = 1 THEN 1 ELSE 0 END) AS full_search_completed,
               SUM(CASE WHEN status = 'partial' THEN 1 ELSE 0 END) AS partial_tasks,
               SUM(CASE WHEN status = 'permanently_failed' THEN 1 ELSE 0 END) AS failed_tasks,
               SUM(CASE WHEN status = 'quarantined' THEN 1 ELSE 0 END) AS quarantined_tasks,
               SUM(CASE WHEN status IN ('pending', 'running') THEN 1 ELSE 0 END) AS pending_tasks,
               SUM(CASE WHEN full_search_complete = 1 AND total_expected = 0 THEN 1 ELSE 0 END) AS legitimate_empty_searches
        FROM crawl_tasks
        """
    ).fetchone()

    weighted = conn.execute(
        """
        SELECT SUM(k.monthly_searches) AS total_weight,
               SUM(CASE WHEN ct.first_screen_complete = 1 AND ct.identity_valid = 1 THEN k.monthly_searches ELSE 0 END) AS fs_weight,
               SUM(CASE WHEN ct.full_search_complete = 1 AND ct.identity_valid = 1 THEN k.monthly_searches ELSE 0 END) AS full_weight
        FROM crawl_tasks ct
        JOIN keywords k ON k.keyword_id = ct.keyword_id
        """
    ).fetchone()

    run_stats = conn.execute(
        """
        SELECT COALESCE(SUM(requests_attempted), 0) AS requests_attempted,
               COALESCE(SUM(pages_validated), 0) AS pages_validated,
               COALESCE(SUM(retries), 0) AS retries,
               COALESCE(SUM(rate_limits), 0) AS rate_limits,
               COALESCE(SUM(failed_requests), 0) AS failed_requests,
               COALESCE(SUM(quarantined_responses), 0) AS quarantined_responses
        FROM crawl_runs
        """
    ).fetchone()

    total_tasks = totals["total_tasks"] or 0
    fs_measured = totals["first_screen_measured"] or 0
    full_completed = totals["full_search_completed"] or 0
    partial_tasks = totals["partial_tasks"] or 0
    failed_tasks = totals["failed_tasks"] or 0
    quarantined_tasks = totals["quarantined_tasks"] or 0
    pending_tasks = totals["pending_tasks"] or 0
    empty_searches = totals["legitimate_empty_searches"] or 0

    total_w = weighted["total_weight"] or 0
    fs_w = weighted["fs_weight"] or 0
    full_w = weighted["full_weight"] or 0

    unweighted_fs_cov = round(100.0 * fs_measured / total_tasks, 2) if total_tasks else 0.0
    unweighted_full_cov = round(100.0 * full_completed / total_tasks, 2) if total_tasks else 0.0
    weighted_fs_cov = round(100.0 * fs_w / total_w, 2) if total_w else 0.0
    weighted_full_cov = round(100.0 * full_w / total_w, 2) if total_w else 0.0

    # Breakdowns
    by_date = [
        dict(r)
        for r in conn.execute(
            """
            SELECT ct.day,
                   COUNT(*) AS expected,
                   SUM(CASE WHEN ct.first_screen_complete = 1 AND ct.identity_valid = 1 THEN 1 ELSE 0 END) AS first_screen_measured,
                   SUM(CASE WHEN ct.full_search_complete = 1 AND ct.identity_valid = 1 THEN 1 ELSE 0 END) AS full_completed,
                   SUM(CASE WHEN ct.status = 'partial' THEN 1 ELSE 0 END) AS partial,
                   SUM(CASE WHEN ct.status = 'quarantined' THEN 1 ELSE 0 END) AS quarantined,
                   SUM(CASE WHEN ct.status = 'permanently_failed' THEN 1 ELSE 0 END) AS failed
            FROM crawl_tasks ct
            GROUP BY ct.day
            ORDER BY ct.day
            """
        ).fetchall()
    ]

    by_store = [
        dict(r)
        for r in conn.execute(
            """
            SELECT s.store_id, s.name, s.city,
                   COUNT(*) AS expected,
                   SUM(CASE WHEN ct.first_screen_complete = 1 AND ct.identity_valid = 1 THEN 1 ELSE 0 END) AS first_screen_measured,
                   SUM(CASE WHEN ct.full_search_complete = 1 AND ct.identity_valid = 1 THEN 1 ELSE 0 END) AS full_completed,
                   SUM(CASE WHEN ct.status = 'quarantined' THEN 1 ELSE 0 END) AS quarantined,
                   SUM(CASE WHEN ct.status = 'partial' THEN 1 ELSE 0 END) AS partial
            FROM crawl_tasks ct
            JOIN stores s ON s.store_id = ct.store_id
            GROUP BY s.store_id
            ORDER BY s.store_id
            """
        ).fetchall()
    ]

    by_failure_reason = [
        dict(r)
        for r in conn.execute(
            """
            SELECT issue_type, severity, COUNT(*) AS count,
                   GROUP_CONCAT(DISTINCT day) AS days,
                   GROUP_CONCAT(DISTINCT store_id) AS stores
            FROM quality_issues
            GROUP BY issue_type, severity
            ORDER BY count DESC
            """
        ).fetchall()
    ]

    if total_tasks == 0 or unweighted_fs_cov < 50.0:
        quality_state = "unavailable"
    elif quarantined_tasks > 0 and unweighted_fs_cov < 95.0:
        quality_state = "inconsistent"
    elif partial_tasks > 0 or failed_tasks > 0 or quarantined_tasks > 0 or pending_tasks > 0:
        quality_state = "partial"
    else:
        quality_state = "complete"

    return {
        "quality_state": quality_state,
        "total_expected_tasks": total_tasks,
        "first_screen_measured": fs_measured,
        "full_search_completed": full_completed,
        "partial_searches": partial_tasks,
        "failed_searches": failed_tasks,
        "quarantined_responses": quarantined_tasks,
        "pending_searches": pending_tasks,
        "legitimate_empty_searches": empty_searches,
        "missing_observations": failed_tasks + quarantined_tasks + pending_tasks,
        "unweighted_first_screen_coverage_pct": unweighted_fs_cov,
        "unweighted_full_coverage_pct": unweighted_full_cov,
        "weighted_first_screen_coverage_pct": weighted_fs_cov,
        "weighted_full_coverage_pct": weighted_full_cov,
        "crawl_stats": dict(run_stats),
        "by_date": by_date,
        "by_store": by_store,
        "by_failure_reason": by_failure_reason,
    }


def get_quality_issues(conn: sqlite3.Connection, limit: int = 100, offset: int = 0) -> list[dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT qi.id, qi.store_id, s.name AS store_name, s.city, qi.keyword,
               qi.day, qi.page, qi.issue_type, qi.severity, qi.detail, qi.detected_at
        FROM quality_issues qi
        LEFT JOIN stores s ON s.store_id = qi.store_id
        ORDER BY qi.day DESC, qi.id DESC
        LIMIT ? OFFSET ?
        """,
        (limit, offset),
    ).fetchall()
    return [dict(r) for r in rows]
