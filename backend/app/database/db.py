"""SQLite WAL storage layer with full crawl checkpoints, raw responses, and quality logs."""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from backend.app.config import get_settings


def connect(db_path: Path | str | None = None, readonly: bool = False) -> sqlite3.Connection:
    path = Path(db_path) if db_path else get_settings().database_path
    if readonly:
        conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True, timeout=15.0, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA query_only = ON;")
        conn.execute("PRAGMA busy_timeout = 5000;")
        return conn

    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    return conn


@contextmanager
def transaction(conn: sqlite3.Connection) -> Iterator[sqlite3.Connection]:
    try:
        conn.execute("BEGIN")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS stores (
    store_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    lat REAL,
    lng REAL
);

CREATE TABLE IF NOT EXISTS keywords (
    keyword_id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL UNIQUE,
    monthly_searches INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS crawl_runs (
    run_id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    status TEXT NOT NULL,
    base_url TEXT NOT NULL,
    requests_attempted INTEGER NOT NULL DEFAULT 0,
    pages_validated INTEGER NOT NULL DEFAULT 0,
    retries INTEGER NOT NULL DEFAULT 0,
    rate_limits INTEGER NOT NULL DEFAULT 0,
    failed_requests INTEGER NOT NULL DEFAULT 0,
    quarantined_responses INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS crawl_tasks (
    store_id TEXT NOT NULL,
    keyword_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    total_expected INTEGER,
    pages_expected INTEGER,
    last_page_ok INTEGER NOT NULL DEFAULT 0,
    first_screen_complete INTEGER NOT NULL DEFAULT 0,
    full_search_complete INTEGER NOT NULL DEFAULT 0,
    identity_valid INTEGER NOT NULL DEFAULT 1,
    last_error TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (store_id, keyword_id, day),
    FOREIGN KEY (store_id) REFERENCES stores(store_id),
    FOREIGN KEY (keyword_id) REFERENCES keywords(keyword_id)
);

CREATE TABLE IF NOT EXISTS crawl_pages (
    store_id TEXT NOT NULL,
    keyword_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    page INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    total_returned INTEGER,
    has_next INTEGER,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    last_attempt_at TEXT,
    next_retry_at TEXT,
    completed_at TEXT,
    PRIMARY KEY (store_id, keyword_id, day, page),
    FOREIGN KEY (store_id, keyword_id, day) REFERENCES crawl_tasks(store_id, keyword_id, day)
);

CREATE TABLE IF NOT EXISTS search_results (
    store_id TEXT NOT NULL,
    keyword_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    position INTEGER NOT NULL,
    product_id TEXT NOT NULL,
    title TEXT NOT NULL,
    brand TEXT NOT NULL,
    price INTEGER NOT NULL,
    mrp INTEGER NOT NULL,
    in_stock INTEGER NOT NULL,
    sponsored INTEGER NOT NULL,
    page INTEGER NOT NULL,
    fetched_at TEXT NOT NULL,
    PRIMARY KEY (store_id, keyword_id, day, position),
    FOREIGN KEY (store_id) REFERENCES stores(store_id),
    FOREIGN KEY (keyword_id) REFERENCES keywords(keyword_id)
);

CREATE TABLE IF NOT EXISTS raw_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requested_store_id TEXT NOT NULL,
    returned_store_id TEXT,
    keyword TEXT NOT NULL,
    day TEXT NOT NULL,
    page INTEGER NOT NULL,
    http_status INTEGER NOT NULL,
    request_params TEXT NOT NULL,
    attempt_number INTEGER NOT NULL,
    validation_result TEXT NOT NULL,
    response_hash TEXT NOT NULL,
    payload_zlib BLOB,
    fetched_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quality_issues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    store_id TEXT NOT NULL,
    keyword TEXT NOT NULL,
    day TEXT NOT NULL,
    page INTEGER,
    issue_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    detail TEXT NOT NULL,
    detected_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_query_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    tools_called TEXT NOT NULL,
    answer_preview TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_results_day_brand ON search_results(day, brand);
CREATE INDEX IF NOT EXISTS idx_results_kw_day ON search_results(keyword_id, day);
CREATE INDEX IF NOT EXISTS idx_results_prod_store_day ON search_results(product_id, store_id, day);
CREATE INDEX IF NOT EXISTS idx_tasks_status_day ON crawl_tasks(status, day);
CREATE INDEX IF NOT EXISTS idx_pages_status ON crawl_pages(status, day);
CREATE INDEX IF NOT EXISTS idx_quality_day ON quality_issues(day, issue_type);
CREATE INDEX IF NOT EXISTS idx_raw_lookup ON raw_responses(requested_store_id, keyword, day, page);
"""


def init_db(conn: sqlite3.Connection) -> None:
    conn.executescript(SCHEMA_SQL)
    conn.commit()
