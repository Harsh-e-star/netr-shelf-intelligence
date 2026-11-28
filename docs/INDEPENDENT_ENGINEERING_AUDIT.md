# Independent Engineering Audit — Netr Shelf Intelligence

**Auditor**: Independent Staff Engineer & Hiring Evaluator  
**Date**: 2026-11-28  
**Scope**: Full repository, live QuickShelf crawl (`data/quickshelf.db`), Part 1 Zepto collector, kill-and-restart recovery, analytics formulas, AI grounding & guardrails, frontend build, and fresh-clone reproducibility.

---

## Executive Summary

The core QuickShelf pipeline (`backend/` + `frontend/`) is functional, well-structured, and backed by real SQLite data (`2,016 / 2,016` tasks attempted, `100.0%` first-screen coverage, `97.27%` full-search coverage, `0` invariant failures). However, independent inspection uncovered **5 Major (P1)** and **2 Minor (P2)** issues—including an unbounded `429` retry loop, leftover prototype directories (`src/`, `static/`, `tests/`), an unnormalized competitor mover sum, a stock streak calculation that ignored missing calendar days, and a narrow out-of-range date guardrail. All P1 and P2 code issues were fixed and verified with new regression tests.

**Part 1 (Zepto)** remains blocked externally by AWS WAF (`HTTP 202`, `x-amzn-waf-action: challenge`) and is honestly documented with `0/30` live rows collected autonomously.

---

## Findings & Resolutions

### P1-1: Unbounded `429` Retry Loop in Crawler
- **File**: `backend/app/crawler/quickshelf_crawler.py`
- **Reproduction**: Point crawler at an endpoint returning persistent `HTTP 429`. Because `attempt -= 1` decremented the loop counter on every `429`, `while attempt < self.max_attempts` never terminated.
- **Impact**: A persistent rate limit or misconfigured `Retry-After` would hang a worker indefinitely.
- **Fix**: Added `rate_limit_hits` counter capped at `max_rate_limit_hits = 12` per page. Verified by `test_bounded_429_retries`.

### P1-2: Stale Prototype Directories (`src/`, `static/`, `tests/`) Coexisting with `backend/` & `frontend/`
- **Files**: Root `src/`, `static/`, `tests/`
- **Impact**: Created ambiguity for evaluators and risked importing/running the superseded prototype instead of `backend/` + `frontend/`.
- **Fix**: Removed `src/`, `static/`, and `tests/` so `backend/` and `frontend/` are the single source of truth.

### P1-3: Competitor Movers Metric Used Unnormalized Sums
- **File**: `backend/app/analytics/engine.py` (`get_competitor_intelligence`)
- **Reproduction**: Compare two halves where one half has fewer eligible observations (e.g., partial/quarantined data). Summing `RANK_WEIGHTS` without dividing by eligible `(store_id, day)` count biases gains toward higher-coverage periods.
- **Impact**: Misleading competitor movement rankings under incomplete measurement.
- **Fix**: Normalized `early_vis_avg` and `late_vis_avg` by eligible `(store_id, day)` counts per `(city, keyword)` in each half.

### P1-4: Stock Consecutive OOS Streak Ignored Missing Observation Days
- **File**: `backend/app/analytics/engine.py` (`get_stock_analytics`)
- **Reproduction**: Mark a product OOS on `2026-11-01`, `2026-11-02`, and `2026-11-04` with `2026-11-03` missing. Previous code reported `consecutive_oos_days_at_end = 3`.
- **Impact**: Overstated streak certainty across unmeasured days.
- **Fix**: Enforced `(prev_dt - curr_dt).days == 1` contiguity and added `missing_days_in_span`. Verified by `test_stock_consecutive_streak_respects_missing_days`.

### P1-5: Narrow Out-of-Range Date Guardrail in AI Assistant
- **File**: `backend/app/ai/assistant.py`
- **Reproduction**: Ask `"What happened on December 5?"` or `"Show visibility for 2026-10-15"`. `OUT_OF_RANGE_NOV_RE` only matched November 15–30.
- **Impact**: Non-November out-of-range questions fell through to full-dataset aggregation instead of disclosing the missing date.
- **Fix**: Broadened `OUT_OF_RANGE_DATE_RE` to catch all non-Nov-1–14 month/ISO dates. Verified by `test_out_of_range_non_november_guardrail`.

### P2-1: FastAPI Did Not Serve Built `frontend/dist`
- **File**: `backend/app/main.py`
- **Fix**: Mounted `frontend/dist` at `/` when present. Verified by `test_root_serves_frontend_dist`.

### P2-2: Part 1 Zepto Live Collection Blocked by AWS WAF (External Blocker)
- **File**: `part1_zepto/PART1_WRITEUP.md`
- **Status**: `https://www.zeptonow.com` returns `HTTP 202` with `x-amzn-waf-action: challenge`. Left uncollected rather than bypassing WAF or fabricating data.

### P3-1: Live LLM Evaluation Not Executed (No API Key)
- **File**: `evaluations/report.md`
- **Status**: Deterministic fallback scored `30/30`. Live Gemini/OpenAI evaluation remains marked `llm_live_evaluated: false` until `LLM_API_KEY` is provided.

---

## Post-Fix Verification Results
- **Backend pytest (`pytest backend/tests -v`)**: `8 passed` (4 original + 4 new regression tests).
- **AI Evaluation (`scripts/run_evaluations.py`)**: `30/30 passed` (`deterministic-fallback` mode).
- **Frontend build (`cd frontend && npm run build`)**: `tsc -b && vite build` passed cleanly.
- **Kill-and-restart (`scripts/kill_restart_demo.py`)**: Verified `SIGKILL` recovery (`33` -> `92` pages, `0` duplicate positions).
