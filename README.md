# Netr Shelf Intelligence

Enterprise quick-commerce shelf visibility, data quality, and grounded AI analytics platform for **Peakfuel** on QuickShelf (Part 2), plus direct HTTP collector for Zepto (Part 1).

> Original assignment files (`BACKGROUND.md`, `QUICKSHELF_API.md`, `quickshelf_mock.py`, `Founding Engineer take-home — brief.docx`) are preserved untouched at the repository root.

---

## 1. Architecture & Repository Structure

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full system diagram.

- `backend/` — FastAPI server, resumable async crawler, strict response validator, SQLite WAL storage, data quality engine, deterministic analytics (`1/log2(rank+1)`), 12 grounded AI tools, and pytest suite.
- `frontend/` — React + TypeScript + Vite + Tailwind CSS + Recharts + Lucide enterprise dashboard.
- `part1_zepto/` — Zepto direct HTTP collector (`zepto_scraper.py`) and methodology/blocker report (`PART1_WRITEUP.md`).
- `evaluations/` — 30-question AI evaluation suite, expected ground-truth answers, and separate deterministic & live LLM reports.
- `scripts/` — `kill_restart_demo.py`, `run_evaluations.py`, and `snapshot.py`.
- `docs/` — Traceability matrix, audit report, interview guide, architecture, ADRs, metric definitions, data quality policy, scaling, and AI disagreements.
- `evidence/` — Kill-and-restart verification JSON and responsive desktop/tablet/mobile screenshots.
- `ai_chat_logs/` — Sanitized Antigravity and Codex conversation transcripts.

---

## Exact Commands to Run the Project

### Prerequisites
- Python 3.10+ and [`uv`](https://docs.astral.sh/uv/)
- Node.js 20+ and `npm`

### Install
```bash
make setup
# or manually:
uv sync --locked
cd frontend && npm ci
```

### Configure Environment
Copy `.env.example` to `.env` and optionally set `LLM_API_KEY` (default Gemini model: `gemini-3.1-flash-lite`; OpenAI-compatible supported). The dashboard and deterministic AI fallback work without an API key.
```bash
cp .env.example .env
```

### Run End-to-End
1. **Option A — Live Crawl** (Terminal 1 & 2, ~10.5 min):
   ```bash
   make mock
   make crawl
   ```
   **Option B — Fast Reproducible Snapshot** (~1 sec, hydrates `data/quickshelf.db` from `data/quickshelf_snapshot.json.gz`):
   ```bash
   make restore-snapshot
   ```
2. **Start the FastAPI backend** (Terminal 2):
   ```bash
   make backend
   ```
3. **Start the React frontend** (Terminal 3):
   ```bash
   make frontend
   ```
   Open [http://127.0.0.1:5173](http://127.0.0.1:5173) (or [http://127.0.0.1:8000](http://127.0.0.1:8000) after `make build`).

---

## 3. Tests, Kill-Restart Demo & AI Evaluations

```bash
npm test --prefix frontend  # Analyst Markdown and display regressions
make test-backend  # Backend-only tests, with no frontend build required
make test          # Builds the frontend, then runs the full backend suite
make build         # Standalone TypeScript check and Vite production build
make kill-demo     # SIGKILL, resume, and check duplicates and completed-page refetches
make eval       # Runs live with a configured key, deterministic otherwise
```

To retain prior output, use `.venv/bin/python scripts/run_evaluations.py --require-live --output-dir evaluations/my-run`. See [AI evaluation](docs/AI_EVALUATION.md) for the strict checks and their limits.

---

## 4. Analytics Methodology & Data Quality Guarantees

- **First-screen visibility**: `1 / log2(rank + 1)` over positions `1–8`, with organic and sponsored visibility kept strictly separate and aggregated by `monthly_searches`.
- **Missing ≠ Zero**: Quarantined (`store_id` mismatch) or failed observations are excluded from denominators and surfaced in the Data quality section.
- **Stock deduplication**: Deduplicated by `(product_id, store_id, day)` with conflicting multi-keyword observations excluded (`262` excluded) and calendar-contiguous OOS streaks.

---

## Main Engineering Decisions

- SQLite WAL and atomic page commits keep the checkpoint and accepted rows consistent after interruption. Raw response validation protects the analytical dataset from silent failures.
- The API and read-only AI tools share one deterministic analytics engine. The analyst cites scoped tool results and has a labeled fallback when its provider cannot finish.
- The briefing pairs the latest measured day with the immediately preceding day using shared store-keyword coverage. The trend charts also retain selected-period and weekly views. [Engineering decisions](docs/ENGINEERING_DECISIONS.md)

## What I Deliberately Left Out

- A distributed scheduler and analytical warehouse. The local mock workload fits SQLite and one resumable crawler, which a reviewer can reproduce directly.
- Inventory quantities and causal explanations for ranking changes. The API supplies search-observed stock flags and rankings, which support availability and observed displacement.
- Zepto live samples and CSV rows pending authorized access and verified delivery-store mappings. The collection code, current methodology and coverage report describe the available evidence.

## Scaling to 40 Stores × 150 Keywords × 4 Daily Crawls

That workload creates 24,000 daily tasks and up to 72,000 search pages at three pages per task. Partition by store and scheduled window, enforce provider limits through a shared limiter, persist idempotent page checkpoints and raw payloads, and precompute scoped aggregates as read concurrency grows. [Capacity and migration plan](docs/PRODUCTION_SCALING.md)

## Where I Disagreed With AI-Generated Code

I replaced the suggested end-of-task checkpoint with atomic per-page commits to preserve completed work after termination. I also rejected sending the raw database to the LLM and supplied scoped deterministic metrics through typed read-only tools. [Decision examples](docs/AI_DISAGREEMENTS.md)

## Known Limitations & Documentation Index

- **Part 1 Zepto for Amul is blocked (0/30).** Normal Chrome search works and all three area candidates were selected. Exact delivery-store mapping and direct HTTP collection await a provider-approved route. The collector is covered by synthetic tests. See [methodology](part1_zepto/PART1_WRITEUP.md) and [coverage evidence](part1_zepto/coverage_report.json).
- [Dashboard design and verification](docs/UI_UX_REPORT.md) · [Release verification](docs/FINAL_RELEASE_REPORT.md)
- [Traceability Matrix](docs/TRACEABILITY_MATRIX.md) · [Final Release Report](docs/FINAL_RELEASE_REPORT.md) · [Interview Guide](docs/INTERVIEW_GUIDE.md)
- [Independent Audit](docs/INDEPENDENT_ENGINEERING_AUDIT.md) · [Engineering Decisions](docs/ENGINEERING_DECISIONS.md) · [Metric Definitions](docs/METRIC_DEFINITIONS.md)
- [Production Scaling (40×150×4/day)](docs/PRODUCTION_SCALING.md) · [AI Disagreements](docs/AI_DISAGREEMENTS.md) · [Submission Checklist](docs/SUBMISSION_CHECKLIST.md)

[Public Netr product research and assignment alignment](docs/NETR_PRODUCT_ALIGNMENT.md)
