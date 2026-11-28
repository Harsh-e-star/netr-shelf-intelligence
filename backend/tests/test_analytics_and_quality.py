"""Tests for deterministic analytics, rank-weighting, stock deduplication, and quality engine."""

from __future__ import annotations

import math
from pathlib import Path

from backend.app.analytics.engine import MAX_TOP8_WEIGHT, RANK_WEIGHTS, get_stock_analytics, get_visibility
from backend.app.database.db import connect, init_db, transaction
from backend.app.validation.quality_engine import get_quality_summary


def _seed_analytics_db(db_path: Path):
    conn = connect(db_path)
    init_db(conn)
    with transaction(conn):
        conn.executemany(
            "INSERT INTO stores VALUES (?, ?, ?, ?, ?)",
            [("S01", "Koramangala", "Bengaluru", 12.9, 77.6), ("S02", "Indiranagar", "Bengaluru", 12.9, 77.6)],
        )
        conn.execute("INSERT INTO keywords (keyword_id, keyword, monthly_searches) VALUES (1, 'protein bar', 90000)")
        conn.execute("INSERT INTO keywords (keyword_id, keyword, monthly_searches) VALUES (2, 'oats', 10000)")

        tasks = [
            ("S01", 1, "2026-11-01", "complete", 8, 1, 1, 1, 1, 1, None, "2026-11-01T00:00:00Z"),
            ("S02", 1, "2026-11-01", "quarantined", None, None, 0, 0, 0, 0, "store_id_mismatch", "2026-11-01T00:00:00Z"),
            ("S01", 2, "2026-11-01", "complete", 8, 1, 1, 1, 1, 1, None, "2026-11-01T00:00:00Z"),
        ]
        conn.executemany("INSERT INTO crawl_tasks VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", tasks)

        # S01 protein bar: Peakfuel at pos 1 (sponsored) and pos 2 (organic)
        # S01 oats: P001 appears again with conflicting in_stock=0 vs 1 -> conflict must be excluded!
        rows = [
            ("S01", 1, "2026-11-01", 1, "P001", "Peakfuel Bar 1", "Peakfuel", 90, 100, 1, 1, 1, "2026-11-01T00:00:00Z"),
            ("S01", 1, "2026-11-01", 2, "P002", "Peakfuel Bar 2", "Peakfuel", 90, 100, 0, 0, 1, "2026-11-01T00:00:00Z"),
            ("S01", 2, "2026-11-01", 1, "P001", "Peakfuel Bar 1", "Peakfuel", 90, 100, 0, 0, 1, "2026-11-01T00:00:00Z"),
        ]
        conn.executemany("INSERT INTO search_results VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", rows)
    return conn


def test_rank_weighted_visibility_and_stock_conflict(tmp_path: Path):
    conn = _seed_analytics_db(tmp_path / "analytics.db")
    try:
        vis = get_visibility(conn, keyword="protein bar")
        # S02 is quarantined -> excluded (1 eligible, 2 expected -> 50% coverage)
        assert vis["eligible_observations"] == 1
        assert vis["expected_observations"] == 2
        assert vis["unweighted_coverage_pct"] == 50.0

        exp_spon = round(100.0 * RANK_WEIGHTS[1] / MAX_TOP8_WEIGHT, 2)
        exp_org = round(100.0 * RANK_WEIGHTS[2] / MAX_TOP8_WEIGHT, 2)
        assert math.isclose(vis["sponsored_visibility"], exp_spon, abs_tol=0.02)
        assert math.isclose(vis["organic_visibility"], exp_org, abs_tol=0.02)

        stock = get_stock_analytics(conn)
        # P001 has conflicting stock (1 on protein bar, 0 on oats) -> excluded; P002 is OOS (0)
        assert stock["stock_conflicts_excluded"] == 1
        assert stock["clean_observations"] == 1
        assert stock["observed_availability_pct"] == 0.0

        q = get_quality_summary(conn)
        assert q["quarantined_responses"] == 1
        assert q["first_screen_measured"] == 2
    finally:
        conn.close()
