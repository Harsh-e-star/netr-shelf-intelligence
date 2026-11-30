# Netr Shelf Intelligence release report

**November 29, 2026 · PART 1 BLOCKED**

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

- Backend pytest passed 12/12. TypeScript and Vite production build passed. An unpacked copy of the archive installed with locked Python and npm dependencies, restored 47,249 rows, built the frontend, and passed the suite. That check used an extracted submission tree.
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

The repository is already hosted on [GitHub](https://github.com/Harsh-e-star/netr-shelf-intelligence), with initial commit `5650a36`. The existing deployment is linked on [Render](https://netr-shelf-intelligence.onrender.com/). This update is local and awaits approval to commit and push.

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
- The preceding submission-audit strict live suite scored **29/30**, deterministic **30/30**, independent numerical probes **3/3**. Q12 passed with the expected tool and the verified daily comparison. The sole strict miss was Q14 after a provider HTTP 429 and labeled deterministic fallback. Earlier evaluation artifacts are preserved. [Latest live report](../evaluations/submission_audit/live_report.md) · [Deterministic report](../evaluations/submission_audit/deterministic/deterministic_report.md)
- Production build, **26/26 backend tests** and **6/6 frontend tests** passed. The ZIP contains all available deliverables and excludes local credentials and runtime files. Part 1 live products remain outstanding.

## November 29 engineering and desktop audit

- **Briefing.** The validated snapshot measures **23.95%** on November 14 versus **24.21%** on November 13 across 144 matched store-keyword pairs, a **−0.26 pp** change. November 14 is the latest measured day in the snapshot. The comparison uses the preceding calendar day within scope and is unavailable if a valid adjacent match is missing. Selected-window and weekly metrics are preserved. Independent SQL reproduced **24.12%** for protein bar on November 8–14 (84 observations). [Independent SQL verification](../evidence/desktop_audit_snapshot.json)
- **Competitors.** Matched examples identify the brand, store, keyword, dates, rank and organic or sponsored placement. Each example requires an observed Peakfuel loss and a competitor gain at the same placement. Stock remains the first recommendation. The data support observed co-movement. [Analytics regression](../backend/tests/test_analytics_and_quality.py)
- **Crawler.** The unchanged mock was checked against the original committed bytes. A fresh 14-day crawl validated 5,602 pages across 2,016 tasks in 646 seconds. It isolated 55 partial tasks, confirmed 70 legitimate empty results and repeated with zero search-page requests. [Fresh crawl and idempotency](../evidence/desktop_audit_fresh_crawl.json) SIGKILL testing resumed from 31 to 99 validated pages with zero duplicate positions and zero refetches of completed pages. Backend tests also exercise 429, 500, 502, timeouts, malformed bodies, quarantines, genuine empties, and idempotent reruns. [Recovery evidence](../evidence/desktop_audit_recovery.json)
- **Desktop.** The 60:40 trend and competitor panels, 360 px chart heights and one-row KPI layout were checked at 1280, 1440, 1536, 1920 and 2560 px. The current build includes a scoped previous-day briefing, CSV and expansion controls, direct labels, a city-grouped heatmap, rank changes, an observed-stock meter and coverage progress. [Browser verification](UI_UX_REPORT.md)
- **Tests.** Production build, **27/27 backend tests** and **6/6 frontend tests** passed. `make test-backend` excludes the frontend mount assertion. `make test` builds the frontend before running the full suite.
- **AI.** Final deterministic **30/30** at 15.2 ms mean. Final strict live **5/30**. All 25 provider prompts returned HTTP 429 after retries, and the five guardrail cases passed. The first run in this pass scored **9/30** (18 HTTP 429s, two HTTP 503s and one timeout). The preceding 29/30 run remains archived. Two new scoped questions exercised the labeled fallback. The answers matched scoped visibility and identified Grainly gaining the sponsored fifth slot for oats at Viman Nagar. [Final deterministic](../evaluations/desktop_audit/final/deterministic/deterministic_report.md) · [Final strict live](../evaluations/desktop_audit/final/live_report.md) · [Novel questions](../evidence/desktop_audit_novel_questions.json) · [Failure classification](AI_EVALUATION.md)
- **Zepto.** Amul remains selected. Three browser place candidates were observed, and direct authorized coverage remains **0/30**. The live CSV and representative API responses remain outstanding. [Methodology](../part1_zepto/PART1_WRITEUP.md)

The archive was extracted to a clean directory for locked dependency installation, snapshot restoration (47,249 rows), 26 backend-only tests, six frontend tests, the production build, all 27 backend integration tests and the deterministic evaluation. Both sanitized conversation logs and all historical evaluation reports are included. [Submission checklist](SUBMISSION_CHECKLIST.md) · [Assignment compliance matrix](TRACEABILITY_MATRIX.md)

## Final UI/UX refinement pass

- **Frontend polish (`frontend/src/App.tsx`, `frontend/src/components/ChartsSection.tsx`, `frontend/src/components/KpiCard.tsx`, `frontend/src/components/AskDrawer.tsx`, `frontend/src/components/AnalystMetrics.tsx`, `frontend/src/index.css`, `frontend/index.html`)**: Unified design tokens (`#F5F8F7` canvas, `#E2E8E5` borders, `#059669` primary emerald, `#064E3B` forest, `#047857` WCAG AA emerald foreground text, `#6D59A8` muted purple sponsored visibility), untruncated KPI cards with accessible metric explanation toggles and verified real-data sparklines, 7-point executive Morning Briefing leading with `23.95%` on November 14 (`−0.26 pp` vs November 13) and keeping stock ahead of competition, side-by-side `410px` equal-height 60:40 primary charts across all desktop sizes (`1280×800`–`2560×1440`), `● Peakfuel` highlight in Brand Share Comparison, all 12 keyword labels with left/right value placement and dynamic card height, 6-band heatmap legend matching cell classes plus keyboard-accessible detail bar, paginated 6-row Keyword and Stock tables with `Out of stock` prioritization and non-overlapping headers, lazy-loaded `AskDrawer` chunk (`177.09 kB`), and loading skeletons with `prefers-reduced-motion` support.
- **Verification**: `cd frontend && npm run build` (`tsc -b && vite build`) passed in `1.70s`; `cd frontend && npm test` passed `6/6`; `.venv/bin/pytest backend/tests -v` passed `27/27` (`9.53s`); deterministic AI evaluation passed `30/30` (`14.2 ms` mean, `0` fallbacks, archived in [evaluations/final_ui_deterministic/deterministic_report.md](../evaluations/final_ui_deterministic/deterministic_report.md)); Puppeteer across nine viewports (`320×844` to `2560×1440`) reported `0` console errors, `0` page errors, `0` horizontal overflow, `0` table clipping on desktop widths, API-matched KPI figures, and `0` `axe-core` WCAG 2.2 AA violations across all six audited screens ([UI report](UI_UX_REPORT.md) · [Browser verification](../evidence/final_10_browser_verification.json)). Local changes are ready for final user approval before committing, pushing to GitHub, and triggering Render redeploy.

## Premium dashboard refinement

The premium evidence and source are bundled in `submission/netr-shelf-intelligence-premium.zip`. The local premium build was verified at six desktop sizes and 320, 390 and 768 px. Both primary chart cards measure 410 px across the desktop range. Backend tests passed 27/27, frontend tests 6/6, the production build passed and the deterministic evaluation scored 30/30. [Before and after evidence](UI_UX_REPORT.md) · [Deterministic report](../evaluations/premium_ui/deterministic/deterministic_report.md)

## November 30 Blinkit scope change

Jai Agrawal approved Blinkit for Part 1. Amul and the original three Bengaluru localities and ten keywords remain in scope. This supersedes the Zepto status above. The Zepto files are preserved as investigation history.

A direct request to the public Blinkit homepage returned HTTP 403 with an HTML content type. Chrome was opened, but no inspection connection was available and macOS denied tab-title read access. Blinkit's terms restrict automated extraction. The proposed direct HTTP adapter has synthetic test coverage and awaits a Blinkit-approved interface and verified response contract. All 30 search combinations are unattempted. The CSV contains its header only, and there are no raw product samples or verified store mappings. [Blinkit methodology](../part1_blinkit/PART1_WRITEUP.md) · [Coverage](../part1_blinkit/coverage_report.json)

All 27 existing Python regressions and three new Blinkit tests passed with loopback access. All six frontend tests and the production build passed. The refreshed local submission archive includes the Blinkit deliverables and preserved Zepto evidence. QuickShelf source and deployment were left untouched.

### Blinkit WAF follow-up

The direct homepage response included `cf-mitigated: challenge` and `server: cloudflare` with HTTP 403. Chrome DevTools MCP could not attach to the existing session because macOS denied access to its debugging port file. The collector now records distinct authentication, WAF, request, location, rate-limit, and server failure categories. [WAF investigation](../part1_blinkit/WAF_INVESTIGATION.md)

Follow-up verification passed all 38 Python tests, including 11 Blinkit tests and 27 existing regressions.

The final retry captured successful public storefront navigation, a guest paneer search and continuation, and three serviceable locality selections in a temporary Chrome profile. All three responses had blank postal codes. The existing Chrome profile remained inaccessible. Both storefront search requests returned HTTP 200 at `POST /v1/layout/search`. The merchant identifier could not be tied to a fulfillment store. Direct collection remains 0/30 with all combinations unattempted and a header-only CSV. The package includes structural browser evidence and the proposed adapter. No raw product samples or parity comparison are available. [Browser evidence](../part1_blinkit/browser_observations.json)
