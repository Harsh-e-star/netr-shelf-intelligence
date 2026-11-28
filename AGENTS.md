# AGENTS.md — Persistent Instructions for ChatGPT Codex

## Mandatory Startup Rules
1. Read `CODEX_HANDOVER.md` completely before beginning any work.
2. Read the original assignment files at the repository root (`BACKGROUND.md`, `QUICKSHELF_API.md`, `quickshelf_mock.py`, and `Founding Engineer take-home — brief.docx`) before modifying any functionality.
3. Continue the existing `Netr Shelf Intelligence` implementation (`backend/`, `frontend/`, `part1_zepto/`). Do **not** rebuild the project from scratch.

## Integrity & Preservation Rules
- **Preserve original assignment files**: Never modify `BACKGROUND.md`, `QUICKSHELF_API.md`, `quickshelf_mock.py`, or `Founding Engineer take-home — brief.docx`.
- **Preserve Part 2**: The QuickShelf crawler, SQLite WAL storage, quality engine, deterministic analytics, React/TS dashboard, and Gemini tool-calling assistant are already implemented and verified. Do not unnecessarily redesign or refactor them.
- **Never fabricate data or results**: Never invent Zepto products, store IDs, CSV rows, raw responses, test results, or evaluation scores.
- **Never bypass access controls**: Do not bypass AWS WAF, CAPTCHAs, bot challenges, or authentication gates. Use authorized browser sessions or legitimate API access only.
- **Never expose credentials**: Never print `.env` values, API keys, session cookies, or auth tokens in chat, logs, screenshots, or Git.
- **Never publish without approval**: Do not run `git commit`, `git push`, create public repositories, or send emails without explicit user approval.

## Repository Conventions & Commands
- **Python environment**: `.venv/` managed by `uv` (`pyproject.toml`, `uv.lock`, Python 3.12).
- **Frontend**: `frontend/` (React 18 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Lucide).
- **Run backend tests**: `.venv/bin/pytest backend/tests -v` (or `make test`)
- **Build frontend**: `cd frontend && npm run build` (or `make build`)
- **Run AI evaluations**: `.venv/bin/python scripts/run_evaluations.py` (add `--require-live` for live Gemini)
- **Snapshot restore**: `.venv/bin/python scripts/snapshot.py restore` (or `make restore-snapshot`)

## Architectural Constraints
- Keep `backend/app/analytics/engine.py` as the single deterministic source of truth for both FastAPI endpoints and AI tools.
- Never treat unmeasured/quarantined observations as zero (`null` / excluded from denominators).
- Keep organic and sponsored visibility strictly separate.
- Update `docs/SUBMISSION_CHECKLIST.md`, `docs/FINAL_RELEASE_REPORT.md`, and `docs/IMPLEMENTATION_STATUS.md` whenever deliverables change.
