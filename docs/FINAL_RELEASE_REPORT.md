# Netr Shelf Intelligence release report

**November 28, 2026 · BLOCKED BY MANDATORY REQUIREMENT**

Part 1 live coverage is 0/30. The working Chrome session verified search and address autocomplete. Exact store serviceability and approval for direct HTTP collection remain pending. The workspace includes a collector scaffold, the exact CSV column order, the collection and validation plan, and an access request draft. The required live CSV and raw product samples are missing. [Coverage evidence](../part1_zepto/coverage_report.json) · [Access request draft](ZEPTO_ACCESS_REQUEST.md)

## QuickShelf results

| Measure | Result |
|---|---|
| Crawl tasks | 2,016, including 1,961 complete and 55 partial |
| Validated pages and legitimate empty searches | 5,602 pages and 70 verified empty searches |
| First-screen and full-search coverage | 100% and 97.27% |
| Peakfuel visibility | 26.45% total, 25.04% organic, 1.41% sponsored |
| Matched week-over-week change | −2.31 percentage points |
| Protein bar change | −6.89 percentage points |
| Search-observed stock availability | 93.3%, with 262 conflicting observations excluded |

The crawl ran during earlier development. This takeover restored its snapshot and retrieved the same counts and headline analytics from the running dashboard API. [Historical metric audit](INDEPENDENT_ENGINEERING_AUDIT.md) · [Traceability](TRACEABILITY_MATRIX.md)

## Takeover checks

- Backend pytest passed 12/12. TypeScript and Vite production build passed. An unpacked copy of the archive installed with locked Python and npm dependencies, restored 47,249 rows, built the frontend, and passed the suite. Git history is still empty, so the clean-copy validation used the proposed submission tree.
- The recovery demo resumed from 32 to 78 validated pages after SIGKILL with zero duplicate positions. [Recovery evidence](../evidence/takeover_kill_restart.json)
- Chrome checked the production dashboard at five sizes. Browser checks exercised keyboard drill-down, scoped filters, stock and keyword tables, error recovery, live tool evidence, copy and drawer focus. [UI report and screenshots](UI_UX_REPORT.md)
- Deterministic AI suite passed 30/30. Live Gemini Flash-Lite returned the expected 26.45% visibility through the browser. The takeover live run scored 23/30 under the original strict criteria, passed all three SQL probes, and had two provider-error fallbacks. Both cases succeeded on targeted live retries. The earlier run scored 24/30 with zero fallbacks. [AI methodology](AI_EVALUATION.md) · [Live rerun](../evaluations/takeover_live_report.md) · [Deterministic rerun](../evaluations/takeover_deterministic_report.md)


## Final quality pass

- The follow-up strict live run scored **29/30**, with **3/3** independent numeric probes and one fallback. The first fresh run scored **25/30** with five fallbacks. All seven cases from the preceding 23/30 run passed both fresh runs. Q12, the visibility-decline timing question, remained the sole follow-up miss. The deterministic suite passed **30/30**. [Follow-up live results](../evaluations/final_quality/followup/live_report.md) · [First fresh results](../evaluations/final_quality/live_report.md) · [Deterministic results](../evaluations/final_quality/followup/deterministic/deterministic_report.md)
- Reviewed all seven misses from the earlier 23/30 strict live run. Five were valid alternate tool selections and two were provider failures. The November 10 fallback also reported the wrong scope. The original evaluation questions and scoring criteria are preserved. [Case-by-case review](../evaluations/final_quality/previous_miss_review.md)
- Dashboard date, city, store, and keyword bounds now carry through to executed analytical tools. Relative dates and single named dates are resolved before tool execution. The analyst preserves the original request scope on retry. Store and product-history results respect the selected filters. Keyword movers now expose organic loss separately from total loss.
- Provider calls use three attempts per call and an 85-second overall budget with bounded backoff and Retry-After support. After the evidence-gathering turns, the model gets one tool-disabled synthesis turn within the same budget. A remaining failure returns a labeled fallback.
- Independent SQL and the visibility API both measured **24.12%** for protein bar on November 8–14, across 84 eligible observations. Browser verification matched all five active filters and **21.50%** visibility for the selected Bengaluru, Koramangala store scope. [Final browser evidence](../evidence/final_quality_browser.txt)
- Final production build passed and **15/15** backend tests passed. Chrome inspected five viewports and confirmed that the dashboard and analyst fit at 320 px. Axe found zero violations in the tested screens. Manual screen-reader testing remains outstanding. [Dashboard review](UI_UX_REPORT.md)
- All 13 historical evaluation files and four original assignment inputs matched the previous ZIP byte for byte. The Codex conversation export was refreshed and sanitized.

## Packaging and publication

The local submission archive is `submission/netr-shelf-intelligence.zip`. It excludes local credentials and backups, runtime databases, virtual environments, dependency directories, build output, and Git metadata. It includes the original assignment inputs, both lockfiles, source, snapshot, tests, evidence and sanitized chat logs. The candidate files were checked for configured secrets, common credential patterns and private paths. npm audit reported zero vulnerabilities. See the [checklist](SUBMISSION_CHECKLIST.md) and [email draft](SUBMISSION_EMAIL.md).

After Part 1 is complete and publication is approved, create a private GitHub repository and use the following commands from the project root.

```bash
git add -- .github .env.example .gitignore AGENTS.md BACKGROUND.md CODEX_HANDOVER.md CODEX_START_PROMPT.md \
  'Founding Engineer take-home — brief.docx' Makefile QUICKSHELF_API.md README.md \
  ai_chat_logs backend data/quickshelf_snapshot.json.gz docker-compose.yml docs \
  evaluations evidence frontend part1_zepto pyproject.toml quickshelf_mock.py scripts uv.lock
git diff --cached --stat
git diff --cached --check
git commit -m "Prepare Netr Shelf Intelligence take-home submission"
git remote add origin "git@github.com:<OWNER>/netr-shelf-intelligence.git"
git push -u origin main
```

Grant the reviewer access to the private repository or approved Drive archive, then use the email draft. Publication is pending approval.

## Files changed in this takeover

- Dashboard and build: `frontend/src/App.tsx`, `frontend/src/components/AskDrawer.tsx`, `frontend/src/index.css`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/package.json`, and `frontend/package-lock.json`.
- AI and verification: `backend/app/ai/assistant.py`, `backend/tests/test_ai_and_api.py`, `backend/tests/test_reliability_matrix.py`, `uv.lock`, `Makefile`, `.github/workflows/ci.yml`, and the `evaluations/takeover_*` reports and results.
- Part 1: `part1_zepto/PART1_WRITEUP.md`, `part1_zepto/coverage_report.json`, and `docs/ZEPTO_ACCESS_REQUEST.md`.
- Documentation and evidence: README, both Codex handover files, release and traceability documents, email and interview drafts, `docs/UI_UX_REPORT.md`, the `ai_chat_logs/` exports and README, and the new `evidence/before_*`, `evidence/after_*`, browser verification and takeover recovery evidence.
- Local configuration and package: `LLM_MODEL` in ignored `.env`, exclusion rules in `.gitignore`, and the ignored submission ZIP.

## Analyst rendering update

The drawer now renders GitHub-flavored Markdown, including semantic tables, without enabling raw HTML. The revised layout keeps the report context, copy action and evidence accessible, with internal scrolling for wide tables. Compact charts use validated values from supported deterministic tool results. The Gemini prompt now asks for a direct answer, structured comparisons and date-specific caveats. The API preserves Markdown line breaks and keeps Gemini thought parts out of the answer.

All six frontend rendering tests, 15 backend tests and the production build passed. Seven requested live Gemini questions rendered in Chrome, with six tables and three tool-backed charts. A 12-column, 60-row stress fixture verified internal scrolling at 320 px. [Screenshots and browser evidence](UI_UX_REPORT.md)

The post-prompt strict live evaluation scored **28/30**, with all three independent numerical checks passing. Q12 used the same deterministic fallback seen in the preceding run. Q21 used the morning-summary tool for yesterday’s result and missed the expected visibility-tool check. The preceding 29/30 result remains archived. The deterministic suite scored **30/30**. [Post-prompt live report](../evaluations/analyst_rendering/live_report.md) · [Deterministic report](../evaluations/analyst_rendering/deterministic/deterministic_report.md)

## Browser follow-up and product alignment

The working Chrome session verified two product searches and identified the search, autocomplete, place-details and coordinate lookup requests. Direct collection remains at 0/30 pending provider authorization and a confirmed delivery-store mapping. The existing collector now uses the observed GET search shape and explicit configuration for approved endpoints. The morning briefing puts stock evidence first after reviewing Netr’s public Digital Shelf materials. The analyst table and copy checks passed against the rebuilt production frontend. [Browser observations](../part1_zepto/BROWSER_OBSERVATIONS.md) · [Netr product alignment](NETR_PRODUCT_ALIGNMENT.md)

## Submission audit

- Selected all three named Zepto place candidates in the existing browser. No exact postal-to-store mapping was verified. An earlier Koramangala response exposed store IDs through page serviceability and ETA fields. [Location metadata](../part1_zepto/location_verification.json)
- The original Part 1 specifies Zepto. The official OAuth shopping MCP is a potential alternative only if Netr accepts it and it can provide the required fields. Direct HTTP coverage remains **0/30**. [Clarification draft](ZEPTO_ACCESS_REQUEST.md)
- The collector now validates serviceability, postal scope, per-product store identity, page counts and pagination. It stops after access rejection, separates partial and empty outcomes, and emits a coverage report and field-allowlisted samples. The tests use synthetic responses and no Zepto HTTP calls.
- The analyst now exposes the largest observed drop between consecutive measured days. QuickShelf’s largest measured daily decline was **2.65 pp**, from November 10 to November 11. This evidence does not establish sustained onset or cause. In the browser audit, five requested answers came from Gemini and two used the labeled fallback after HTTP 429 responses. [Browser evidence](../evidence/submission_audit_ai_browser.txt)
- Latest strict live suite **29/30**, deterministic **30/30**, independent numerical probes **3/3**. Q12 passed with the expected tool and the verified daily comparison. The sole strict miss was Q14 after a provider HTTP 429 and labeled deterministic fallback. Earlier evaluation artifacts are preserved. [Latest live report](../evaluations/submission_audit/live_report.md) · [Deterministic report](../evaluations/submission_audit/deterministic/deterministic_report.md)
- Production build, **26/26 backend tests** and **6/6 frontend tests** passed. The ZIP contains all available deliverables and excludes local credentials and runtime files. Part 1 live products remain outstanding.
