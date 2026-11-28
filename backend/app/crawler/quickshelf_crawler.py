"""Resumable QuickShelf crawler with per-page transactional checkpoints and raw capture."""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import random
import sqlite3
import time
import zlib
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import httpx

from backend.app.config import get_settings
from backend.app.database.db import connect, init_db, transaction
from backend.app.validation.response_validator import MAX_PAGES, PAGE_SIZE, validate_search_response

logger = logging.getLogger("netr.crawler")
DEFAULT_DAYS = [f"2026-11-{d:02d}" for d in range(1, 15)]


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class AdaptiveRateLimiter:
    """Async token bucket with shared Retry-After global cooldown."""

    def __init__(self, rate: float = 10.5, burst: int = 10) -> None:
        self.rate = rate
        self.cap = max(1, burst)
        self.tokens = float(self.cap)
        self.last = time.monotonic()
        self.cooldown_until = 0.0
        self._lock = asyncio.Lock()

    async def acquire(self) -> None:
        while True:
            wait_for = 0.0
            async with self._lock:
                now = time.monotonic()
                if now < self.cooldown_until:
                    wait_for = self.cooldown_until - now
                else:
                    self.tokens = min(self.cap, self.tokens + (now - self.last) * self.rate)
                    self.last = now
                    if self.tokens >= 1.0:
                        self.tokens -= 1.0
                        return
                    wait_for = (1.0 - self.tokens) / self.rate
            await asyncio.sleep(min(wait_for, 1.0))

    async def trigger_cooldown(self, retry_after: float) -> None:
        async with self._lock:
            target = time.monotonic() + retry_after + random.uniform(0.05, 0.25)
            if target > self.cooldown_until:
                self.cooldown_until = target
            self.tokens = 0.0


class QuickShelfCrawler:
    def __init__(
        self,
        base_url: str | None = None,
        db_path: Path | str | None = None,
        concurrency: int = 8,
        rate_limit: float = 10.5,
        max_attempts: int = 5,
        connect_timeout: float = 5.0,
        read_timeout: float = 14.0,
        retry_exhausted: bool = False,
        days: list[str] | None = None,
    ) -> None:
        settings = get_settings()
        self.base_url = (base_url or settings.quickshelf_base_url).rstrip("/")
        self.db_path = db_path or settings.database_path
        self.concurrency = concurrency
        self.limiter = AdaptiveRateLimiter(rate=rate_limit, burst=max(4, int(rate_limit)))
        self.max_attempts = max_attempts
        self.timeout = httpx.Timeout(read_timeout, connect=connect_timeout)
        self.retry_exhausted = retry_exhausted
        self.days = days or DEFAULT_DAYS
        self.stop_requested = False

        self.stats = {
            "requests_attempted": 0,
            "pages_validated": 0,
            "retries": 0,
            "rate_limits": 0,
            "failed_requests": 0,
            "quarantined_responses": 0,
            "tasks_completed": 0,
        }

    def request_stop(self) -> None:
        self.stop_requested = True

    async def _fetch_metadata_json(self, client: httpx.AsyncClient, path: str) -> dict[str, Any]:
        url = f"{self.base_url}{path}"
        for attempt in range(self.max_attempts):
            await self.limiter.acquire()
            self.stats["requests_attempted"] += 1
            try:
                resp = await client.get(url, timeout=self.timeout)
            except (httpx.TimeoutException, httpx.TransportError):
                self.stats["retries"] += 1
                await asyncio.sleep(min(6.0, 0.5 * (2**attempt)) + random.uniform(0.05, 0.2))
                continue
            if resp.status_code == 429:
                self.stats["rate_limits"] += 1
                self.stats["retries"] += 1
                await self.limiter.trigger_cooldown(float(resp.headers.get("Retry-After", "1")))
                continue
            if resp.status_code >= 500:
                self.stats["retries"] += 1
                await asyncio.sleep(min(6.0, 0.5 * (2**attempt)))
                continue
            resp.raise_for_status()
            return resp.json()
        raise RuntimeError(f"Failed to fetch metadata endpoint {path}")

    async def _bootstrap(self, client: httpx.AsyncClient, conn: sqlite3.Connection) -> None:
        stores_data = await self._fetch_metadata_json(client, "/v1/stores")
        kw_data = await self._fetch_metadata_json(client, "/v1/keywords")
        stores = stores_data["stores"]
        keywords = kw_data["keywords"]
        now = _utc_now()

        with transaction(conn):
            # Recover abandoned running tasks/pages from abrupt termination
            conn.execute("UPDATE crawl_tasks SET status='pending', updated_at=? WHERE status='running'", (now,))
            conn.execute("UPDATE crawl_pages SET status='pending' WHERE status='running'", ())

            conn.executemany(
                """
                INSERT INTO stores (store_id, name, city, lat, lng)
                VALUES (:store_id, :name, :city, :lat, :lng)
                ON CONFLICT(store_id) DO UPDATE SET
                    name=excluded.name, city=excluded.city, lat=excluded.lat, lng=excluded.lng
                """,
                stores,
            )
            conn.executemany(
                """
                INSERT INTO keywords (keyword, monthly_searches)
                VALUES (:keyword, :monthly_searches)
                ON CONFLICT(keyword) DO UPDATE SET monthly_searches=excluded.monthly_searches
                """,
                keywords,
            )

            kw_map = {
                r["keyword"]: r["keyword_id"]
                for r in conn.execute("SELECT keyword_id, keyword FROM keywords").fetchall()
            }
            task_rows = [
                (s["store_id"], kw_map[k["keyword"]], day, "pending", now)
                for day in self.days
                for s in stores
                for k in keywords
            ]
            conn.executemany(
                """
                INSERT OR IGNORE INTO crawl_tasks (store_id, keyword_id, day, status, updated_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                task_rows,
            )

    def _save_raw_response(
        self,
        conn: sqlite3.Connection,
        *,
        req_store: str,
        ret_store: str | None,
        keyword: str,
        day: str,
        page: int,
        http_status: int,
        attempt: int,
        validation_result: str,
        raw_bytes: bytes,
    ) -> None:
        digest = hashlib.sha256(raw_bytes).hexdigest()
        compressed = zlib.compress(raw_bytes, level=6)
        params_json = json.dumps({"store": req_store, "keyword": keyword, "day": day, "page": page})
        conn.execute(
            """
            INSERT INTO raw_responses (
                requested_store_id, returned_store_id, keyword, day, page,
                http_status, request_params, attempt_number, validation_result,
                response_hash, payload_zlib, fetched_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                req_store,
                ret_store,
                keyword,
                day,
                page,
                http_status,
                params_json,
                attempt,
                validation_result,
                digest,
                compressed,
                _utc_now(),
            ),
        )

    async def _process_task(
        self,
        client: httpx.AsyncClient,
        conn: sqlite3.Connection,
        db_lock: asyncio.Lock,
        task: dict[str, Any],
    ) -> None:
        store_id = task["store_id"]
        keyword_id = task["keyword_id"]
        keyword = task["keyword"]
        day = task["day"]
        start_page = max(1, int(task["last_page_ok"]) + 1)
        expected_total = task["total_expected"]

        async with db_lock:
            with transaction(conn):
                conn.execute(
                    "UPDATE crawl_tasks SET status='running', updated_at=? WHERE store_id=? AND keyword_id=? AND day=?",
                    (_utc_now(), store_id, keyword_id, day),
                )

        for page in range(start_page, MAX_PAGES + 1):
            if self.stop_requested:
                return

            # Check existing page status if resuming partial/retryable
            async with db_lock:
                p_row = conn.execute(
                    "SELECT status, attempt_count FROM crawl_pages WHERE store_id=? AND keyword_id=? AND day=? AND page=?",
                    (store_id, keyword_id, day, page),
                ).fetchone()
                prior_attempts = p_row["attempt_count"] if p_row else 0
                if p_row and p_row["status"] == "complete":
                    continue

            attempt = prior_attempts
            rate_limit_hits = 0
            max_rate_limit_hits = 12
            page_ok = False
            quarantined = False
            last_err = ""
            vr = None

            while attempt < self.max_attempts:
                if self.stop_requested:
                    return
                attempt += 1
                await self.limiter.acquire()
                if self.stop_requested:
                    return

                self.stats["requests_attempted"] += 1
                now = _utc_now()
                raw_bytes = b""
                http_status = 0
                payload: Any = None

                try:
                    resp = await client.get(
                        f"{self.base_url}/v1/search",
                        params={"store": store_id, "keyword": keyword, "day": day, "page": page},
                        timeout=self.timeout,
                    )
                    http_status = resp.status_code
                    raw_bytes = resp.content
                    if http_status == 200:
                        try:
                            payload = resp.json()
                        except ValueError:
                            payload = None
                except (httpx.TimeoutException, httpx.TransportError) as exc:
                    last_err = f"network:{type(exc).__name__}"
                    self.stats["retries"] += 1
                    backoff = min(8.0, 0.5 * (2 ** (attempt - 1))) + random.uniform(0.05, 0.25)
                    next_retry = (datetime.now(timezone.utc) + timedelta(seconds=backoff)).isoformat(timespec="seconds")
                    async with db_lock:
                        with transaction(conn):
                            conn.execute(
                                """
                                INSERT INTO crawl_pages (store_id, keyword_id, day, page, status, attempt_count, last_error, last_attempt_at, next_retry_at)
                                VALUES (?, ?, ?, ?, 'retryable_failed', ?, ?, ?, ?)
                                ON CONFLICT(store_id, keyword_id, day, page) DO UPDATE SET
                                    status='retryable_failed', attempt_count=excluded.attempt_count,
                                    last_error=excluded.last_error, last_attempt_at=excluded.last_attempt_at,
                                    next_retry_at=excluded.next_retry_at
                                """,
                                (store_id, keyword_id, day, page, attempt, last_err, now, next_retry),
                            )
                    await asyncio.sleep(backoff)
                    continue

                if http_status == 429:
                    self.stats["rate_limits"] += 1
                    self.stats["retries"] += 1
                    rate_limit_hits += 1
                    retry_after = float(resp.headers.get("Retry-After", "1"))
                    last_err = f"http_429(retry_after={retry_after})"
                    if rate_limit_hits >= max_rate_limit_hits:
                        break
                    await self.limiter.trigger_cooldown(retry_after)
                    attempt -= 1  # Don't burn 5xx retry budget on bounded 429 pacing
                    continue

                vr = validate_search_response(
                    requested_store=store_id,
                    requested_keyword=keyword,
                    requested_day=day,
                    requested_page=page,
                    http_status=http_status,
                    payload=payload,
                    expected_total_from_prev_page=expected_total if page > 1 else None,
                )

                if vr.valid:
                    page_ok = True
                    self.stats["pages_validated"] += 1
                    expected_total = vr.total
                    pages_expected = 1 if vr.total == 0 else min(MAX_PAGES, (vr.total + PAGE_SIZE - 1) // PAGE_SIZE)
                    is_last_page = (page >= pages_expected) or (not vr.has_next)
                    task_status = "complete" if is_last_page else "running"
                    fs_complete = 1 if page >= 1 else 0
                    full_complete = 1 if is_last_page else 0

                    async with db_lock:
                        with transaction(conn):
                            self._save_raw_response(
                                conn,
                                req_store=store_id,
                                ret_store=vr.returned_store_id,
                                keyword=keyword,
                                day=day,
                                page=page,
                                http_status=http_status,
                                attempt=attempt,
                                validation_result="valid",
                                raw_bytes=raw_bytes,
                            )
                            if vr.results:
                                conn.executemany(
                                    """
                                    INSERT OR REPLACE INTO search_results (
                                        store_id, keyword_id, day, position, product_id, title,
                                        brand, price, mrp, in_stock, sponsored, page, fetched_at
                                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                                    """,
                                    [
                                        (
                                            store_id,
                                            keyword_id,
                                            day,
                                            int(r["position"]),
                                            r["product_id"],
                                            r["title"],
                                            r["brand"],
                                            int(r["price"]),
                                            int(r["mrp"]),
                                            1 if r["in_stock"] else 0,
                                            1 if r["sponsored"] else 0,
                                            page,
                                            now,
                                        )
                                        for r in vr.results
                                    ],
                                )
                            conn.execute(
                                """
                                INSERT INTO crawl_pages (
                                    store_id, keyword_id, day, page, status, total_returned,
                                    has_next, attempt_count, last_error, last_attempt_at, completed_at
                                ) VALUES (?, ?, ?, ?, 'complete', ?, ?, ?, NULL, ?, ?)
                                ON CONFLICT(store_id, keyword_id, day, page) DO UPDATE SET
                                    status='complete', total_returned=excluded.total_returned,
                                    has_next=excluded.has_next, attempt_count=excluded.attempt_count,
                                    last_error=NULL, last_attempt_at=excluded.last_attempt_at,
                                    completed_at=excluded.completed_at
                                """,
                                (store_id, keyword_id, day, page, vr.total, 1 if vr.has_next else 0, attempt, now, now),
                            )
                            conn.execute(
                                """
                                UPDATE crawl_tasks
                                SET status=?, total_expected=?, pages_expected=?, last_page_ok=?,
                                    first_screen_complete=?, full_search_complete=?, identity_valid=1,
                                    last_error=NULL, updated_at=?
                                WHERE store_id=? AND keyword_id=? AND day=?
                                """,
                                (
                                    task_status,
                                    expected_total,
                                    pages_expected,
                                    page,
                                    fs_complete,
                                    full_complete,
                                    now,
                                    store_id,
                                    keyword_id,
                                    day,
                                ),
                            )
                    if is_last_page:
                        self.stats["tasks_completed"] += 1
                        return
                    break

                # Invalid response
                last_err = f"{vr.issue_type}: {vr.detail}"
                if vr.quarantine:
                    quarantined = True
                    self.stats["quarantined_responses"] += 1
                    async with db_lock:
                        with transaction(conn):
                            self._save_raw_response(
                                conn,
                                req_store=store_id,
                                ret_store=vr.returned_store_id,
                                keyword=keyword,
                                day=day,
                                page=page,
                                http_status=http_status,
                                attempt=attempt,
                                validation_result=f"quarantined:{vr.issue_type}",
                                raw_bytes=raw_bytes,
                            )
                            conn.execute(
                                "DELETE FROM search_results WHERE store_id=? AND keyword_id=? AND day=?",
                                (store_id, keyword_id, day),
                            )
                            conn.execute(
                                """
                                INSERT INTO quality_issues (store_id, keyword, day, page, issue_type, severity, detail, detected_at)
                                VALUES (?, ?, ?, ?, ?, 'high', ?, ?)
                                """,
                                (store_id, keyword, day, page, vr.issue_type or "quarantined", vr.detail, now),
                            )
                            conn.execute(
                                """
                                INSERT INTO crawl_pages (store_id, keyword_id, day, page, status, attempt_count, last_error, last_attempt_at)
                                VALUES (?, ?, ?, ?, 'quarantined', ?, ?, ?)
                                ON CONFLICT(store_id, keyword_id, day, page) DO UPDATE SET
                                    status='quarantined', attempt_count=excluded.attempt_count,
                                    last_error=excluded.last_error, last_attempt_at=excluded.last_attempt_at
                                """,
                                (store_id, keyword_id, day, page, attempt, last_err, now),
                            )
                            conn.execute(
                                """
                                UPDATE crawl_tasks
                                SET status='quarantined', first_screen_complete=0, full_search_complete=0,
                                    identity_valid=0, last_error=?, updated_at=?
                                WHERE store_id=? AND keyword_id=? AND day=?
                                """,
                                (last_err, now, store_id, keyword_id, day),
                            )
                    self.stats["tasks_completed"] += 1
                    return

                # Retryable failure (500/502/soft-failure)
                self.stats["retries"] += 1
                backoff = min(6.0, 0.4 * (2 ** (attempt - 1))) + random.uniform(0.05, 0.25)
                next_retry = (datetime.now(timezone.utc) + timedelta(seconds=backoff)).isoformat(timespec="seconds")
                async with db_lock:
                    with transaction(conn):
                        self._save_raw_response(
                            conn,
                            req_store=store_id,
                            ret_store=vr.returned_store_id,
                            keyword=keyword,
                            day=day,
                            page=page,
                            http_status=http_status,
                            attempt=attempt,
                            validation_result=f"retryable:{vr.issue_type}",
                            raw_bytes=raw_bytes,
                        )
                        conn.execute(
                            """
                            INSERT INTO crawl_pages (store_id, keyword_id, day, page, status, attempt_count, last_error, last_attempt_at, next_retry_at)
                            VALUES (?, ?, ?, ?, 'retryable_failed', ?, ?, ?, ?)
                            ON CONFLICT(store_id, keyword_id, day, page) DO UPDATE SET
                                status='retryable_failed', attempt_count=excluded.attempt_count,
                                last_error=excluded.last_error, last_attempt_at=excluded.last_attempt_at,
                                next_retry_at=excluded.next_retry_at
                            """,
                            (store_id, keyword_id, day, page, attempt, last_err, now, next_retry),
                        )
                if vr.retryable and attempt < self.max_attempts:
                    await asyncio.sleep(backoff)
                    continue
                break

            if not page_ok and not quarantined:
                self.stats["failed_requests"] += 1
                now = _utc_now()
                task_status = "partial" if page > 1 else "permanently_failed"
                async with db_lock:
                    with transaction(conn):
                        conn.execute(
                            """
                            INSERT INTO quality_issues (store_id, keyword, day, page, issue_type, severity, detail, detected_at)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                store_id,
                                keyword,
                                day,
                                page,
                                "partial_page_failure" if page > 1 else "permanent_failure",
                                "medium" if page > 1 else "high",
                                last_err or "max_attempts_exhausted",
                                now,
                            ),
                        )
                        conn.execute(
                            """
                            INSERT INTO crawl_pages (store_id, keyword_id, day, page, status, attempt_count, last_error, last_attempt_at)
                            VALUES (?, ?, ?, ?, 'permanently_failed', ?, ?, ?)
                            ON CONFLICT(store_id, keyword_id, day, page) DO UPDATE SET
                                status='permanently_failed', attempt_count=excluded.attempt_count,
                                last_error=excluded.last_error, last_attempt_at=excluded.last_attempt_at
                            """,
                            (store_id, keyword_id, day, page, attempt, last_err, now),
                        )
                        conn.execute(
                            """
                            UPDATE crawl_tasks
                            SET status=?, full_search_complete=0, last_error=?, updated_at=?
                            WHERE store_id=? AND keyword_id=? AND day=?
                            """,
                            (task_status, last_err, now, store_id, keyword_id, day),
                        )
                self.stats["tasks_completed"] += 1
                return

    async def run(self) -> dict[str, Any]:
        conn = connect(self.db_path)
        init_db(conn)
        db_lock = asyncio.Lock()

        with transaction(conn):
            cur = conn.execute(
                "INSERT INTO crawl_runs (started_at, status, base_url) VALUES (?, 'running', ?)",
                (_utc_now(), self.base_url),
            )
            run_id = cur.lastrowid

        try:
            async with httpx.AsyncClient() as client:
                await self._bootstrap(client, conn)

                statuses = ["pending", "running"]
                if self.retry_exhausted:
                    statuses.extend(["permanently_failed", "partial"])
                placeholders = ",".join("?" for _ in statuses)
                rows = conn.execute(
                    f"""
                    SELECT ct.store_id, ct.keyword_id, k.keyword, ct.day,
                           ct.status, ct.total_expected, ct.last_page_ok
                    FROM crawl_tasks ct
                    JOIN keywords k ON k.keyword_id = ct.keyword_id
                    WHERE ct.status IN ({placeholders})
                    ORDER BY ct.day, ct.store_id, k.keyword
                    """,
                    statuses,
                ).fetchall()

                tasks = [dict(r) for r in rows]
                pending_at_start = len(tasks)

                if pending_at_start > 0:
                    queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()
                    for t in tasks:
                        queue.put_nowait(t)

                    async def worker() -> None:
                        while not self.stop_requested:
                            try:
                                t = queue.get_nowait()
                            except asyncio.QueueEmpty:
                                return
                            try:
                                await self._process_task(client, conn, db_lock, t)
                            finally:
                                queue.task_done()

                    await asyncio.gather(*[asyncio.create_task(worker()) for _ in range(self.concurrency)])

            final_status = "interrupted" if self.stop_requested else "complete"
            with transaction(conn):
                conn.execute(
                    """
                    UPDATE crawl_runs
                    SET finished_at=?, status=?, requests_attempted=?, pages_validated=?,
                        retries=?, rate_limits=?, failed_requests=?, quarantined_responses=?
                    WHERE run_id=?
                    """,
                    (
                        _utc_now(),
                        final_status,
                        self.stats["requests_attempted"],
                        self.stats["pages_validated"],
                        self.stats["retries"],
                        self.stats["rate_limits"],
                        self.stats["failed_requests"],
                        self.stats["quarantined_responses"],
                        run_id,
                    ),
                )
            return {"run_id": run_id, "status": final_status, "pending_at_start": pending_at_start, **self.stats}
        finally:
            conn.close()
