# Production Scaling Architecture (40 Stores × 150 Keywords × 4 Crawls/Day)

## Throughput & Volume
- **Per crawl**: `40 × 150 = 6,000` searches (~18,000 page requests before retries).
- **Per day (4 runs)**: `24,000` searches (~72,000 page requests before retries; ~76,000–80,000 with ~8% retry overhead).
- **Per 30-day month**: `720,000` searches (~2.2M page requests).
- **Duration estimate**: At a centralized 50 req/s across a worker pool (respecting platform limits), 18,000 requests take ~6–8 minutes per crawl slot (including 8s slow-tail stores and retries).

## Target Production Stack
1. **Durable Distributed Queue**: PostgreSQL `SKIP LOCKED` or Redis/Temporal with lease timeouts, idempotent job keys `(run_slot, store_id, keyword_id, page)`, and dead-letter queues for exhausted tasks.
2. **Centralized Rate Limiting**: Token bucket in Redis keyed by `(platform, proxy_pool)` with shared `Retry-After` circuit breakers.
3. **Storage**: Migrate from SQLite to **PostgreSQL** partitioned by `crawled_date` (or ClickHouse/BigQuery for multi-year OLAP) + **S3/GCS** for compressed raw JSON payloads.
4. **Incremental Materialization & SLAs**: Compute daily/slot materialized views only after the Data Quality Engine passes coverage SLAs (e.g., >=95% first-screen coverage), alerting PagerDuty/Slack on `store_id` mismatch spikes.
5. **LLM Cost Controls**: Cache deterministic tool outputs by `(question_hash, latest_run_id)` and enforce bounded 2-turn tool loops.
