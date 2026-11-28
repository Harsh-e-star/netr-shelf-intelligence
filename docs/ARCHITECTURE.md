# Architecture — Netr Shelf Intelligence

```
QuickShelf Mock API (http://127.0.0.1:8765)
        │  HTTP GET (/v1/stores, /v1/keywords, /v1/search)
        ▼
[Resumable Async Crawler]  (AdaptiveRateLimiter + ResponseValidator)
        │  Single-transaction per-page commits
        ▼
[SQLite WAL Database]  (data/quickshelf.db)
  ├── stores, keywords, crawl_runs, crawl_tasks, crawl_pages
  ├── search_results (validated rows only)
  ├── raw_responses (zlib-compressed payloads + SHA-256)
  ├── quality_issues (mismatches, 502s, soft failures)
  └── ai_query_logs
        │
        ├──► [Data Quality Engine] (coverage, failure breakdowns)
        ├──► [Deterministic Analytics Engine] (log2 visibility, matched trends, stock dedup)
        │        │
        │        ├──► [FastAPI REST API] (/api/dashboard/summary, /api/analytics/*, /api/quality/*)
        │        └──► [Grounded AI Ask-Box] (12 typed read-only tools -> Gemini / OpenAI / Fallback)
        │
        ▼
[React + TypeScript + Vite + Tailwind + Recharts UI]
```
