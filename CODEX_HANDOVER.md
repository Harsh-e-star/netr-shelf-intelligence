# CODEX_HANDOVER.md — Netr Shelf Intelligence Master Handover

**Latest audit:** Working Chrome verified Zepto search and three named location candidates. Exact delivery-store mapping and approved direct HTTP collection remain pending. The former guessed endpoints and approximate coordinates are historical. Use the current [Part 1 methodology](part1_zepto/PART1_WRITEUP.md), [location evidence](part1_zepto/location_verification.json), and [release report](docs/FINAL_RELEASE_REPORT.md).

## 1. Assignment Overview & Original Files
- **Assignment**: Netr Founding Engineer take-home (**Deadline**: November 30, 2026, 11:59 PM IST; submit to `jai@trynetr.com`).
- **Original files (preserved untouched at repo root)**:
  - `Founding Engineer take-home — brief.docx`: Part 1 (Zepto direct HTTP collection for 3 Bengaluru localities × 10 keywords) + Part 2 (QuickShelf end-to-end pipeline, morning page, grounded Ask-box).
  - `BACKGROUND.md`: Quick-commerce domain rules (first screen = positions 1–8; organic vs. sponsored kept separate; search-volume weighting; stock before competition; unmeasured != 0; 30-second morning brief).
  - `QUICKSHELF_API.md`: QuickShelf endpoints (`/health`, `/v1/stores`, `/v1/keywords`, `/v1/search`), 14-day window (`2026-11-01` to `2026-11-14`), rate-limit & silent-failure notes.
  - `quickshelf_mock.py`: Local synthetic QuickShelf server (`http://127.0.0.1:8765`, Python 3.10+ stdlib).

---

## 2. Current Implementation Status
- **Part 2 (QuickShelf)**: **IMPLEMENTED** — End-to-end crawler, SQLite WAL storage, quality engine, `1/log2(rank+1)` analytics, React/TS/Tailwind/Recharts UI, 12-tool Gemini (`gemini-3.1-flash-lite`) Ask-box + deterministic fallback, `12/12` pytest, `SIGKILL` recovery, portable snapshot, fresh-clone verified.
- **Part 1 (Zepto)**: **BLOCKED (`0/30` live rows)** — `https://www.zeptonow.com` returned AWS WAF (`HTTP 202`, `x-amzn-waf-action: challenge`). Code skeleton & methodology exist; live DevTools verification and authorized collection remain.

---

## 3. Repository Structure
```text
./
├── AGENTS.md / CODEX_HANDOVER.md / CODEX_START_PROMPT.md
├── BACKGROUND.md / QUICKSHELF_API.md / quickshelf_mock.py / Founding Engineer take-home — brief.docx
├── .env.example / .gitignore / Makefile / docker-compose.yml / pyproject.toml / uv.lock / README.md
├── backend/
│   ├── app/
│   │   ├── main.py                              (FastAPI app + mounts frontend/dist if built)
│   │   ├── config.py                            (Loads .env, Settings dataclass)
│   │   ├── database/db.py                       (SQLite WAL schema + connection helpers)
│   │   ├── crawler/quickshelf_crawler.py        (Async crawler, AdaptiveRateLimiter, per-page tx)
│   │   ├── crawler/cli.py                       (CLI entrypoint)
│   │   ├── validation/response_validator.py     (Strict /v1/search validator)
│   │   ├── validation/quality_engine.py         (Coverage & quality diagnostics)
│   │   ├── analytics/engine.py                  (Deterministic log2 visibility, stock dedup, movers)
│   │   ├── ai/tools.py                          (12 typed read-only tools)
│   │   ├── ai/assistant.py                      (Gemini/OpenAI tool-calling loop + guardrails + fallback)
│   │   └── schemas/models.py                    (Pydantic models)
│   ├── tests/                                   (12 tests across 4 files)
│   └── requirements.txt
├── frontend/                                    (React 18 + TS + Vite + Tailwind v4 + Recharts + Lucide)
│   ├── src/App.tsx, src/components/AskDrawer.tsx, src/types/dashboard.ts
│   └── package.json / package-lock.json
├── part1_zepto/
│   ├── zepto_scraper.py                         (Direct HTTP collector skeleton — UNVERIFIED endpoints)
│   └── PART1_WRITEUP.md                         (Blocker & DevTools instructions)
├── data/
│   ├── quickshelf.db                            (13M gitignored runtime DB, 2,016 tasks crawled)
│   └── quickshelf_snapshot.json.gz              (634KB portable snapshot, 47,249 rows)
├── evaluations/                                 (questions.json, expected_answers.json, deterministic_*, live_*)
├── evidence/                                    (kill_restart_evidence.json, screenshot_{desktop,tablet,mobile}.png)
├── scripts/                                     (kill_restart_demo.py, run_evaluations.py, snapshot.py)
├── docs/                                        (TRACEABILITY_MATRIX, FINAL_RELEASE_REPORT, SUBMISSION_CHECKLIST, INTERVIEW_GUIDE, etc.)
└── ai_chat_logs/                                (Sanitized transcript.jsonl + README.md)
```

---

## 4. Technical Architecture, Schema, API & Formulas
- **Database (`backend/app/database/db.py`)**: SQLite WAL (`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;`). Tables: `stores`, `keywords`, `crawl_runs`, `crawl_tasks`, `crawl_pages`, `search_results`, `raw_responses` (zlib-compressed + SHA-256), `quality_issues`, `ai_query_logs`.
- **FastAPI Endpoints (`backend/app/main.py`)**:
  `GET /api/health`, `GET /api/metadata`, `GET /api/dashboard/summary`, `GET /api/analytics/visibility`, `GET /api/analytics/trends`, `GET /api/analytics/keywords`, `GET /api/analytics/stores`, `GET /api/analytics/competitors`, `GET /api/analytics/stock`, `GET /api/quality/summary`, `GET /api/quality/issues`, `GET /api/crawl/status`, `POST /api/ai/ask`.
- **Crawler (`quickshelf_crawler.py`)**: 8 async workers behind `AdaptiveRateLimiter(rate=10.5)`. Caps `429` pacing retries at `max_rate_limit_hits=12`, `5xx`/timeouts at `max_attempts=5`. Recovers abandoned `running` tasks on startup. Commits `search_results`, `crawl_pages`, `crawl_tasks`, and `raw_responses` atomically per page.
- **Analytics (`engine.py`)**:
  - First-screen rank-weighted visibility: `weight(r) = 1 / log2(r + 1)` for `r=1..8`, fixed 8-slot denominator (`3.9547...`).
  - `total_visibility = organic_visibility + sponsored_visibility`; `ad_dependency = sponsored / total * 100` (`null` when `total == 0`).
  - Matched-period comparisons intersect eligible `(store_id, keyword_id)` pairs.
  - Stock deduplicated by `(product_id, store_id, day)`; multi-keyword conflicts excluded (`exclude_conflicting_product_store_day`); streaks enforce `(prev_dt - curr_dt).days == 1`.
- **AI Assistant (`assistant.py` & `tools.py`)**: 12 typed read-only tools (`get_visibility`, `compare_periods`, `get_keyword_performance`, `get_store_performance`, `get_city_performance`, `get_competitor_changes`, `get_stock_issues`, `get_product_history`, `get_top_movers`, `get_data_quality`, `get_morning_summary`, `get_available_dimensions`). Regex guardrails block unsupported metrics (revenue/sales/ROAS), out-of-range dates, and prompt injection. Default model: `gemini-3.1-flash-lite` (note: `gemini-2.5-flash` returned 404, `gemini-3.8-flash` returned 503, `gemini-flash-latest` returned 429 during testing).

---

## 5. Part 1 (Zepto) Complete Context & Continuation Plan
- **Required 3 Localities**: `Koramangala 5th Block, 560095` (`12.9352, 77.6245`), `Whitefield (ITPL Main Road), 560066` (`12.9698, 77.7500`), `Yelahanka New Town, 560064` (`13.0998, 77.5844`).
- **Required 10 Keywords**: `protein bar`, `peanut butter`, `greek yogurt`, `cold coffee`, `energy drink`, `dark chocolate`, `muesli`, `ice cream`, `chips`, `paneer`.
- **What was attempted & observed**:
  - `GET https://www.zeptonow.com` -> `HTTP 202`, `server: CloudFront`, `x-amzn-waf-action: challenge`, `content-length: 0`.
  - `GET https://api.zepto.co.in/api/v1/user/customer/address/serviceability/` -> `HTTP 404` (`x-cache: Error from cloudfront`).
  - Chrome DevTools MCP (`DevToolsActivePort`) was unavailable (remote debugging not enabled).
- **Current Scraper (`part1_zepto/zepto_scraper.py`)**:
  - Assumed/unverified endpoints: `ZEPTO_SERVICEABILITY_URL` (`https://api.zeptonow.com/api/v1/user/customer/address/serviceability/`), `ZEPTO_SEARCH_URL` (`https://api.zeptonow.com/api/v3/search`, `POST`).
  - Unknown `sponsored` / `in stock` / `units available` remain blank `""`.
  - Outputs `part1_zepto/output/zepto_results.csv` (exact 11 columns), `part1_zepto/output/coverage_report.json`, and sanitized `part1_zepto/raw_responses/sample_*.json`.
- **Current Coverage**: **`0/30` combinations collected**. See [latest coverage and access plan](part1_zepto/PART1_WRITEUP.md)..
- **Continuation**: Obtain a platform-approved route for direct HTTP collection or an official alternate requirement from Netr. Browser inspection is available for an authorized, normally functioning session. Keep credentials local and verify the actual contract and parser before collecting any rows.

---

## 6. Part 2 Verified Results & Evidence
- **Crawl (`data/quickshelf.db`, `2026-11-28`)**: `2,016` tasks (`1,961` complete, `55` partial `502`s on `2026-11-09`, `0` failed, `0` quarantined, `70` legitimate empty, `5,602` validated pages, `6,265` requests, `661` retries, `100.0%` first-screen coverage, `97.27%` full-search coverage).
- **Analytics**: Peakfuel `26.45%` weighted visibility (`25.04%` organic, `1.41%` sponsored), `-2.31 pp` matched WoW delta (`144` pairs), `protein bar` `-6.89 pp`, `93.3%` search-observed stock (`262` conflicts excluded).
- **Tests**: `12/12` passed (`pytest backend/tests -v`).
- **Frontend Build**: `tsc -b && vite build` passed (`1.33s`).
- **Evaluations**: Deterministic `30/30` (`evaluations/deterministic_report.md`); historical live `gemini-3.1-flash-lite` `24/30` strict tool match, three SQL numeric probes passed, `0` fallbacks (`evaluations/live_report.md`).
- **Kill-and-Restart**: `evidence/kill_restart_evidence.json` (`33` -> `92` pages after `SIGKILL`, `0` duplicates).
- **Screenshots**: `evidence/screenshot_desktop.png` (`1440×900`), `evidence/screenshot_tablet.png` (`768×1024`), `evidence/screenshot_mobile.png` (`390×844`).
- **Fresh-Clone**: Verified in `an isolated staging copy` (`uv sync`, `npm ci && npm run build`, `snapshot.py restore` `47,249` rows, `12/12` pytest, `30/30` deterministic eval).

---

## 7. Local Development Environment
- **Project Root**: `the directory containing this handover`
- **Runtimes**: Python `3.12.14` (`.venv`), Node.js `v24.21.0`, `npm 11.19.0`, `uv 0.12.18`.
- **Lockfiles**: `uv.lock`, `frontend/package-lock.json`.
- **Ports**: Mock server `:8765`, FastAPI backend `:8000`, Vite frontend `:5173`.
- **Env Var Names** (configure in `.env`, never commit): `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `QUICKSHELF_BASE_URL`, `DATABASE_PATH`, `CORS_ORIGINS`, `ZEPTO_COOKIE`, `ZEPTO_AUTH_TOKEN`, `ZEPTO_SERVICEABILITY_URL`, `ZEPTO_SEARCH_URL`.
- **Key Commands**:
  - `make mock` / `make crawl` / `make restore-snapshot`
  - `make backend` / `make frontend` / `make build`
  - `make test` / `make eval` / `make kill-demo`

---

## 8. Prioritized Remaining Work Plan
- **P0 — Mandatory (Part 1 Zepto)**:
  - Resolve authorized Zepto API access / DevTools inspection with the user.
  - Verify location & search endpoints, update `zepto_scraper.py`, collect all 30 combinations, save `part1_zepto/output/zepto_results.csv`, `coverage_report.json`, sanitized `raw_responses/`, and update `PART1_WRITEUP.md`.
- **P1 — Final Verification (after Part 1 changes)**:
  - Update `docs/TRACEABILITY_MATRIX.md`, `docs/SUBMISSION_CHECKLIST.md`, `docs/FINAL_RELEASE_REPORT.md`.
  - Refresh & sanitize `ai_chat_logs/transcript.jsonl` if needed and run final secret scan + `pytest` + `npm run build`.
- **P2 — Submission (only after user approval)**:
  - Update `docs/SUBMISSION_EMAIL.md` with final links & Part 1 status, commit to private GitHub repo `netr-shelf-intelligence`, and share with `jai@trynetr.com`.
- **Already Completed (do not repeat unnecessarily)**: Part 2 crawler, DB, quality engine, analytics, UI, 12-tool AI integration, `12/12` tests, `SIGKILL` demo, fresh-clone check, and `live_report.md`.

## Post-handover verification

The [current release report](docs/FINAL_RELEASE_REPORT.md) supersedes historical release metrics and status in this handover. The [UI report](docs/UI_UX_REPORT.md) and [AI evaluation notes](docs/AI_EVALUATION.md) document the takeover changes and verification.
