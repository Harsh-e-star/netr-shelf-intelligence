# Engineering Decisions Log

## ADR-001: Preserve Original Assignment Files at Workspace Root
- **Decision**: Keep `BACKGROUND.md`, `QUICKSHELF_API.md`, `quickshelf_mock.py`, and `Founding Engineer take-home — brief.docx` untouched in their original location at the workspace root.
- **Rationale**: The user explicitly required preserving all original files without modification.

## ADR-002: SQLite (WAL Mode) with Per-Page Transactional Checkpoints
- **Decision**: Use SQLite with `PRAGMA journal_mode=WAL;`, `PRAGMA foreign_keys=ON;`, and `crawl_tasks` + `crawl_pages` tables. Commit validated `search_results` and page status in the same transaction.
- **Rationale**: Zero external daemon overhead for local evaluation while surviving abrupt `SIGKILL` without data loss or duplicate rows.

## ADR-003: Quarantining `store_id` Mismatches Instead of Remapping
- **Decision**: If `/v1/search` returns a `store_id` different from the requested `store_id`, log to `quality_issues`, store raw response metadata, mark `crawl_pages`/`crawl_tasks` as `quarantined`, and exclude from analytics denominators.
- **Rationale**: Silently attributing one store's results to another corrupts store-level visibility and stock alerts. Never treat unmeasured/quarantined cells as zero.

## ADR-004: Rank-Weighted Visibility Proxy (`1 / log2(rank + 1)`)
- **Decision**: Use fixed 8-position first-screen denominator (`sum(1/log2(r+1) for r=1..8)`) for both organic and sponsored visibility so `total_visibility = organic_visibility + sponsored_visibility`.
- **Rationale**: Directly reflects `BACKGROUND.md` (positions 1–8 matter; top slots matter far more than position 8) while keeping organic and sponsored visibility additive and comparable.

## ADR-005: Deterministic Analytics Shared by Dashboard and AI Tools
- **Decision**: All numbers returned by `/api/analytics/*` and `/api/ai/ask` come from the same deterministic Python/SQLite analytics module. The LLM only selects tools and synthesizes natural language from tool outputs.
- **Rationale**: Eliminates LLM arithmetic hallucinations and ensures dashboard KPIs and AI answers always agree.

## ADR-006: Respecting AWS WAF on Zepto (Part 1)
- **Decision**: Do not bypass AWS WAF (`x-amzn-waf-action: challenge`) on `zeptonow.com`. Provide `part1_zepto/crawler/zepto_scraper.py` accepting a user-supplied browser session cookie (`ZEPTO_COOKIE`), and document the blocker honestly.
- **Rationale**: Circumventing anti-bot challenges violates platform terms and engineering ethics.
