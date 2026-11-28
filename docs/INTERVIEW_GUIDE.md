# Interview & Live-Build Guide — Netr Shelf Intelligence

## 1. 30-Second Introduction
"I built **Netr Shelf Intelligence**, an end-to-end quick-commerce visibility and stock analytics platform for Peakfuel. It crawls QuickShelf's rate-limited, fault-prone API into SQLite with per-page transactional checkpoints, verifies data quality before computing `1/log2(rank+1)` organic vs. sponsored visibility, and exposes both a React/TypeScript morning dashboard and a grounded Gemini tool-calling analyst."

## 2. Two-Minute Pitch
1. **Business problem**: Quick-commerce brand managers have 30 seconds each morning to see if visibility moved, whether it was organic or paid ads, which competitor displaced them, and whether stockouts are driving the drop—without trusting silent API failures.
2. **Reliability**: The async `httpx` crawler handles `429 Retry-After` via a shared `AdaptiveRateLimiter`, recovers from `500`/`502`/timeouts, quarantines `store_id` mismatches, and commits each validated page atomically to SQLite WAL so `SIGKILL` restarts resume cleanly with zero duplicates.
3. **Trust & Analytics**: `quality_engine.py` separates first-screen (`100%`) from full-search (`97.27%`) coverage and excludes unmeasured cells rather than treating them as zero. Peakfuel averaged `26.45%` visibility (`25.04%` organic, `1.41%` sponsored), dropping `-2.31 pp` WoW, led by `protein bar` (`-6.89 pp`) as Brawn gained share.
4. **Grounded AI**: `assistant.py` uses 12 typed read-only tools backed by `engine.py`, with optional live `gemini-3.1-flash-lite` and a deterministic fallback. See [AI evaluation methodology](AI_EVALUATION.md) for scoring details.

## 3. Five-Minute Technical Demonstration
1. **Dashboard Overview** (`http://127.0.0.1:5173` or `:8000`): Show the morning briefing, its evidence links, and the six KPI cards, including ad dependency.
2. **Visibility Decline**: Point to `protein bar` (`92,000`/mo, `-6.89 pp`) in Priority Action Center & Keyword Intelligence.
3. **Competitor Comparison**: Show Brawn (`24.6%` total, `8.3%` sponsored) in Competitor Share Comparison.
4. **Stock Intelligence**: Show deduplicated search-observed OOS table (`262` multi-keyword conflicts excluded, calendar-contiguous streaks).
5. **Data quality**: Click the first-screen coverage control to show the `55` partial `502`s on `2026-11-09` (page 1 still valid).
6. **AI Analyst (`⌘K`)**: Ask `"How did we do on protein bar this week?"` and expand **Tool evidence**; also test `"How much revenue did we lose?"` to show the guardrail refusal.
7. **Crawler Kill-and-Restart**: Run `make kill-demo` to demonstrate `SIGKILL` recovery (`33` -> `92` pages, `0` duplicates).

---

## 4. Architecture & Database Walkthrough
- **Crawler (`backend/app/crawler/quickshelf_crawler.py`)**: `QuickShelfCrawler._bootstrap` resets abandoned `running` tasks/pages to `pending`, seeds `stores × keywords × 14 days`, and fans out `8` asyncio workers behind `AdaptiveRateLimiter(rate=10.5)`.
- **Validation (`backend/app/validation/response_validator.py`)**: `validate_search_response()` checks HTTP status, JSON root, required fields (`total` missing = soft failure), `store_id`/`keyword`/`day`/`page` identity, `has_next` consistency, position bounds, and duplicate positions/product IDs.
- **SQLite WAL Schema (`backend/app/database/db.py`)**: `stores`, `keywords`, `crawl_runs`, `crawl_tasks` (PK `store_id, keyword_id, day`), `crawl_pages` (PK `store_id, keyword_id, day, page`), `search_results` (PK `store_id, keyword_id, day, position`), `raw_responses` (zlib + SHA-256), `quality_issues`, `ai_query_logs`.
- **Analytics (`backend/app/analytics/engine.py`)**:
  - `weight(r) = 1 / log2(r + 1)` for `r=1..8`; denominator = `3.9547...`.
  - Worked example: Position 1 only -> `1.0 / 3.9547 * 100 = 25.29%`.
  - Matched-period comparison (`compare_periods`) intersects `(store_id, keyword_id)` pairs eligible in both periods.

---

## 5. 25 Technical Interview Questions & Implementation-Specific Answers

1. **Why SQLite WAL instead of Postgres for the take-home?** Zero external daemon setup for reviewers; WAL allows concurrent dashboard reads during crawls and atomic per-page commits. We'd migrate to Postgres at `40×150×4/day` (see `docs/PRODUCTION_SCALING.md`).
2. **How do you guarantee `SIGKILL` safety?** Validated `search_results`, `crawl_pages`, `crawl_tasks`, and `raw_responses` are committed inside a single `with transaction(conn):` block per page.
3. **What happens to tasks that were `running` when `SIGKILL` hit?** `_bootstrap()` runs `UPDATE crawl_tasks SET status='pending' WHERE status='running'` (and same for `crawl_pages`) on startup.
4. **How do you avoid infinite loops on persistent `429`s?** `quickshelf_crawler.py` tracks `rate_limit_hits` per page capped at `max_rate_limit_hits = 12` alongside `max_attempts = 5` for `5xx`/timeouts.
5. **How does `AdaptiveRateLimiter` coordinate 8 workers?** A shared `asyncio.Lock` protects the token bucket and `cooldown_until`; any `429` sets `cooldown_until = max(cooldown_until, now + retry_after + jitter)` and drains tokens.
6. **How do you detect silent HTTP 200 failures?** `validate_search_response()` requires `total` in the payload; HTTP 200 without `total` is classified `missing_required_fields` (retryable soft failure), distinct from `total == 0` (valid empty search).
7. **How do you handle `store_id` mismatches?** Quarantined (`status='quarantined'`, `identity_valid=0`), prior rows for that cell deleted, raw payload saved in `raw_responses`, and excluded from analytics denominators.
8. **Why separate `first_screen_complete` from `full_search_complete`?** If Page 1 succeeds and Page 2 fails with `502`, positions `1–8` are still valid; `first_screen_complete=1` preserves usable top-8 analytics while `full_search_complete=0` flags the gap.
9. **Why `1 / log2(rank + 1)`?** Position 1 (`1.0`) is worth ~3.17× Position 8 (`0.315`), matching shopper scroll decay on mobile dark-store screens.
10. **Why fix the denominator to 8 positions?** Keeps `organic_visibility + sponsored_visibility = total_visibility` additive and comparable across keywords with <8 results.
11. **How is `ad_dependency` defined when `total_visibility == 0`?** Explicitly returns `None` (`null` in JSON) to avoid division-by-zero or misleading `0%`.
12. **How do you weight across keywords?** By `keywords.monthly_searches` (`protein bar` = `92,000` vs `matcha powder` = `2,400`), with equal-store weighting within each keyword.
13. **Why matched-period comparisons?** Comparing unmatched periods lets missing/quarantined stores skew deltas; `compare_periods()` intersects eligible `(store_id, keyword_id)` pairs.
14. **How do you deduplicate stock?** `get_stock_analytics()` groups by `(product_id, store_id, day)` across all keywords.
15. **What if two keywords disagree on `in_stock` for the same `(product_id, store_id, day)`?** `MIN(in_stock) != MAX(in_stock)` is flagged and excluded under `exclude_conflicting_product_store_day` (`262` conflicts excluded).
16. **How do you compute consecutive OOS streaks?** Iterates in reverse chronological order and breaks if `(prev_dt - curr_dt).days != 1`, preventing missing days from inflating streaks.
17. **Why never infer absence from search as out of stock?** A product might simply rank below position 24; only explicit `in_stock=0` observations count.
18. **How does Gemini tool calling work without SQL injection?** `_run_llm_tool_loop` passes 12 declarative tools from `TOOL_REGISTRY`; returned args are filtered through `ALLOWED_TOOL_ARG_KEYS` and executed via parameterized SQLite queries on a `PRAGMA query_only = ON` connection.
19. **How do you handle prompt injection and unsupported metrics?** `INJECTION_RE`, `OUT_OF_RANGE_DATE_RE`, and `UNSUPPORTED_METRIC_RE` intercept fabrication/revenue/out-of-range queries deterministically before calling the LLM.
20. **Why did the historical live Gemini run score `24/30` under the strict tool expectations?** On 5 keyword queries (`Q04, Q05, Q07, Q09, Q10`), Gemini chose `get_keyword_performance` instead of `get_visibility`; on `Q21` it chose `get_morning_summary`. The three independent numeric probes passed. The other cases use routing or guardrail expectations.
21. **How does the dashboard work without an API key?** `answer_question()` falls back to `_deterministic_route()` + `_format_deterministic_answer()` using the exact same 12 tools, labeled `provider="deterministic-fallback"`.
22. **How do Recharts trend lines avoid showing missing data as zero?** `connectNulls={false}` renders `null` days as explicit gaps.
23. **How do you prevent `.env` secrets from leaking?** `.gitignore` excludes `.env` and `.env.*` (except `!.env.example`), `config.py` loads `.env` silently without logging values, and `transcript.jsonl` was scanned and redacted.
24. **Why is Part 1 Zepto marked `BLOCKED`?** `zeptonow.com` returned AWS WAF (`HTTP 202`, `x-amzn-waf-action: challenge`). We refused to bypass WAF or fabricate CSV rows.
25. **When does SQLite break at scale?** At `40 × 150 × 4/day` (`72k` requests/day) with multiple concurrent writer pods, SQLite's single-writer lock becomes a bottleneck—requiring PostgreSQL + distributed task queue + Redis rate limiter.

---

## 6. Ten Practical Live-Build Exercises

1. **Add a new analytics metric (e.g., average discount %)**: Add calculation in `backend/app/analytics/engine.py` (`(mrp - price) / mrp`), expose via `get_dashboard_summary()`, and add a KPI/column in `frontend/src/App.tsx`.
2. **Add a new dashboard filter (e.g., `brand` selector)**: Add `brand` param to `backend/app/main.py` endpoints and `engine.py` `_build_filter_sql()`, then bind a `<select>` in `frontend/src/App.tsx`.
3. **Implement a new AI tool (e.g., `get_price_undercutting`)**: Write `tool_get_price_undercutting(conn, args)` in `backend/app/ai/tools.py` and register it in `TOOL_REGISTRY` (automatically exposed to Gemini/OpenAI declarations).
4. **Handle a new malformed API response (e.g., `price > mrp * 2`)**: Add check in `backend/app/validation/response_validator.py` (`validate_search_response`), returning `ValidationResult(False, True, False, "price_anomaly", ...)`, and add a unit test in `backend/tests/test_reliability_matrix.py`.
5. **Improve retry behavior (e.g., jittered `Retry-After` cap)**: Update `AdaptiveRateLimiter.trigger_cooldown()` in `backend/app/crawler/quickshelf_crawler.py` to cap `retry_after` at e.g. `30s`.
6. **Write a regression test**: Add a `ThreadingHTTPServer` fixture in `backend/tests/test_audit_regressions.py` and assert DB/API state.
7. **Add a new keyword or store**: No code change needed—`quickshelf_crawler.py` discovers `/v1/stores` and `/v1/keywords` dynamically; `INSERT OR IGNORE` adds new `crawl_tasks`.
8. **Add a new API endpoint (e.g., `GET /api/export/csv`)**: Add route in `backend/app/main.py` returning `StreamingResponse` from `engine.py`.
9. **Modify the DB schema (e.g., add `crawl_slot` column)**: Update `SCHEMA_SQL` in `backend/app/database/db.py` (composite PK `(store_id, keyword_id, day, crawl_slot)`), update `scripts/snapshot.py` `TABLES`, and add migration/test.
10. **Debug a failed crawler task**: Query `SELECT * FROM crawl_pages WHERE status != 'complete'` and `SELECT validation_result, payload_zlib FROM raw_responses` (decompress with `zlib.decompress`) to inspect the exact upstream payload.
