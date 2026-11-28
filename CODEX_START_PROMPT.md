# Codex Starting Prompt

Paste this prompt into ChatGPT Codex after opening this repository:

```text
You are taking over the Netr Shelf Intelligence project (Netr Founding Engineer take-home assignment, deadline Nov 30, 2026 11:59 PM IST).

Start by reading:
1. AGENTS.md
2. CODEX_HANDOVER.md
3. The original assignment files at the repo root (BACKGROUND.md, QUICKSHELF_API.md, Founding Engineer take-home — brief.docx)

Context:
- Part 2 (QuickShelf crawler, SQLite WAL storage, quality engine, 1/log2(rank+1) analytics, React/TypeScript dashboard, 12-tool Gemini assistant, 12/12 backend tests, deterministic 30/30 & live Gemini 24/30 tool / three passing independent numeric probes, SIGKILL recovery, portable snapshot, and sanitized AI chat logs) is ALREADY complete and verified. Preserve Part 2 and do not rebuild or unnecessarily refactor it.
- Part 1 (Zepto direct HTTP data collection for 3 Bengaluru localities x 10 keywords) is currently BLOCKED (0/30 collected) because zeptonow.com returned CloudFront AWS WAF (HTTP 202, x-amzn-waf-action: challenge) and local Chrome remote debugging was not enabled.

Your immediate P0 objective:
1. Inspect part1_zepto/zepto_scraper.py and part1_zepto/PART1_WRITEUP.md.
2. Obtain the approved path for direct automation through the platform or the assignment reviewer, then verify location and search requests and schemas. Use normal authorized browsing to corroborate results.
3. Update zepto_scraper.py with the verified contract, collect all 30 locality-keyword combinations via direct HTTP requests (using authorized local .env credentials if required, never printing secrets), generate part1_zepto/output/zepto_results.csv, coverage_report.json, sanitized raw response samples, and update PART1_WRITEUP.md with actual verification results.
4. Run final checks (pytest backend/tests -v, cd frontend && npm run build, secret scan), update docs/SUBMISSION_CHECKLIST.md, docs/FINAL_RELEASE_REPORT.md, and docs/SUBMISSION_EMAIL.md, and wait for my explicit approval before committing or publishing anything.
```
