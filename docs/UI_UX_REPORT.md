# Dashboard design and verification

The original dashboard put five KPIs ahead of the morning narrative and used small, similarly weighted headings throughout. The action table pushed trend charts below the first screen. Keyword row clicks lacked a keyboard equivalent, and the stock list exposed only its first 12 issues.

## Design

The selected direction combines the mint-white surfaces of the enterprise concept with the decision-first structure of the executive concept and the lightweight interactions of the SaaS concept. The work extends the existing single-page React dashboard.

- The overview leads with a matched-period change, supporting stock and competitor evidence, and links into the underlying analysis. Scope-specific first-screen coverage appears beside the briefing. Crawl-wide diagnostics have a separate label and disclose later-page failures.
- Six KPI cards pair values with definitions and available comparisons. The daily line chart uses a zero baseline and gaps for missing observations. The horizontal brand chart separates organic and sponsored contributions using the same colors as the trend chart.
- Report filters constrain invalid date ranges and narrow store choices by city. Mobile filters expand on demand and show the active filter count. Keyboard-operable keyword and store drill-downs move focus to the updated filter. The keyword table has search and sortable columns. Stock issues have search and pagination.
- The analyst uses a native modal dialog with focus restoration, scope and history, suggested questions, Markdown, provider status, retry, copy, and expanded structured tool evidence. The assistant chunk loads on first use. React and Recharts use separate production chunks.

## Screenshots

| Viewport | Before | After |
|---|---|---|
| 1920 × 1080 | [Before](../evidence/before_1920.png) | [After](../evidence/after_1920.png) |
| 1440 × 900 | [Before](../evidence/before_1440.png) | [After](../evidence/after_1440.png) |
| 1280 × 800 | [Before](../evidence/before_1280.png) | [After](../evidence/after_1280.png) |
| 768 × 1024 | [Before](../evidence/before_768.png) | [After](../evidence/after_768.png) |
| 390 × 844 | [Before](../evidence/before_390.png) | [After](../evidence/after_390.png) |

[Visibility charts](../evidence/after_visibility.png) · [Live analyst with tool evidence](../evidence/after_analyst.png) · [Mobile analyst](../evidence/after_mobile_analyst.png)

## Verification

Chrome and Playwright measured the document width at all five sizes and exercised scoped filters, keyboard drill-down, table search and pagination, diagnostics, request retries, live Gemini, answer copy and modal focus return. The mobile drawer was checked at 390 px. Automated axe checks covered desktop, mobile, and the open analyst. See [browser results](../evidence/browser_verification.txt).

The analyst uses request/response delivery and keeps history for the open page session. Crawl-wide counts remain global, while visibility and weighted first-screen coverage follow filters. The tables scroll internally on narrow screens. Automated accessibility checks cover a subset of WCAG and manual screen-reader testing remains outstanding.

## Final quality pass

Visual review retained the dashboard layout. The analyst now keeps the request's filter values on retry, shows the returned date scope on the answer, gives the grounded badge only to tool-backed answers, and contains long evidence inside the drawer. In Chrome, selecting dates, city, store and keyword produced the same 21.50% in the dashboard API and Gemini's executed visibility tool for the selected Koramangala scope. The November 8–14 protein-bar dashboard KPI across all stores was 24.12%.

[Desktop](../evidence/final_quality_1440.png) · [Tablet](../evidence/final_quality_768.png) · [Mobile](../evidence/final_quality_390.png) · [Analyst](../evidence/final_quality_analyst.png) · [Mobile analyst](../evidence/final_quality_mobile_analyst.png) · [Browser evidence](../evidence/final_quality_browser.txt)

## Analyst Markdown and response layout

The original drawer used CommonMark alone. JSON transport retained line breaks, but pipe-table syntax remained a paragraph without the GFM extension. The drawer now renders GitHub-flavored Markdown with HTML and remote images disabled and unsafe link destinations filtered. Valid tables render with column headers, separators and right-aligned figures. Malformed table-like text remains readable as text. Copy preserves the source Markdown.

The drawer separates the question and report scope from the answer. It opens new answers at the top, keeps the composer visible, and puts methodology and tool traces behind expandable controls. Material answer caveats and fallback notices remain visible. Compact charts are generated only for a single supported tool trace with validated numeric fields. Percentage bars use a 0–100% scale. Decline bars show relative magnitude with exact percentage-point labels.

[Before, replayed table response](../evidence/analyst_table_before_1440.png) · [After, same replay on desktop](../evidence/analyst_table_after_1440.png) · [Mobile replay](../evidence/analyst_table_after_390.png) · [320 px, wide-table stress case](../evidence/analyst_wide_table_320.png)

The stress case rendered a 12-column, 60-row table at 320 px. The table scrolls inside its own focusable region, and the drawer and document retain the viewport width. Frontend regressions cover Markdown semantics, multiline preservation, malformed tables, large tables, unsafe HTML and links, and chart input validation.

Chrome exercised all seven requested questions against Gemini. Six answers rendered tables, and three displayed compact tool-backed charts. The browser checks covered source Markdown copy, expandable traces, responsive overflow and mobile accessibility. [Desktop live answer](../evidence/analyst_live_desktop.png) · [Mobile live answer](../evidence/analyst_live_mobile.png) · [Browser check results](../evidence/analyst_live_verification.txt)

A separate production browser check confirmed that date range, city, store and keyword filters reached Gemini’s executed visibility tool. The dashboard and tool both returned 21.50% for that scope, and the scoped desktop axe check reported zero violations. [Scoped live answer](../evidence/analyst_live_scoped.png)

## November 29 desktop refinement

The production layout kept six KPIs in one row and a 60:40 chart grid at every requested desktop size. Both chart plotting containers measured 360 px. Chrome reported zero page overflow at all desktop widths, 768 px tablet and 390 px phone. Trend, competitor and keyword exports were checked against the scoped API. The heatmap store filter and diverging label spacing were verified. Browser checks covered the measured-day briefing, chart toggles, tooltips, expansion and Escape, sidebar and mobile navigation, quality coverage, table search, error retry and active Analyst filters. A labeled Markdown fixture verified the restored drawer's table, copy, tool evidence and mobile fit. Two actual API answers rendered tool-backed figures after provider rate limits triggered the labeled deterministic fallback. [Actual Analyst answers](../evidence/desktop_audit_real_analyst.png) Axe reported zero violations on the checked desktop and mobile Analyst screens. Manual screen-reader testing remains outstanding. [Browser evidence](../evidence/desktop_audit_browser.txt)

| Viewport | Before | After above the fold | After full page |
|---|---|---|---|
| 1280 × 800 | [Before](../evidence/desktop_audit_before_1280.png) | [After](../evidence/desktop_audit_after_1280.png) | [Full page](../evidence/desktop_audit_full_1280.png) |
| 1440 × 900 | [Before](../evidence/desktop_audit_before_1440.png) | [After](../evidence/desktop_audit_after_1440.png) | [Full page](../evidence/desktop_audit_full_1440.png) |
| 1536 × 864 | | [After](../evidence/desktop_audit_after_1536.png) | [Full page](../evidence/desktop_audit_full_1536.png) |
| 1920 × 1080 | [Before](../evidence/desktop_audit_before_1920.png) | [After](../evidence/desktop_audit_after_1920.png) | [Full page](../evidence/desktop_audit_full_1920.png) |
| 2560 × 1440 | | [After](../evidence/desktop_audit_after_2560.png) | [Full page](../evidence/desktop_audit_full_2560.png) |
| 768 × 1024 | [Before](../evidence/desktop_audit_before_768.png) | [After](../evidence/desktop_audit_after_768.png) | |
| 390 × 844 | [Before](../evidence/desktop_audit_before_390.png) | [After](../evidence/desktop_audit_after_390.png) | [Analyst](../evidence/desktop_audit_mobile_analyst.png) |

## Final 10/10 UI/UX refinement

A final product-polish pass refined typography, color tokens, executive hierarchy, chart alignment, table usability, accessibility, and multi-viewport responsiveness while preserving every verified backend calculation and API contract.

### Design and hierarchy improvements

- **Unified design system**: Standardized canvas `#F5F8F7`, crisp white surfaces `#FFFFFF`, borders `#E2E8E5`, primary emerald `#059669`, deep forest `#064E3B`, primary ink `#0F172A`, secondary text `#475569`, accessible negative red `#B91C1C`, warning amber `#B45309`, and a consistent muted purple `#6D59A8` (`#5B4694` text) for sponsored visibility across charts, tooltips, legends, KPI sparklines, and Analyst breakdown bars.
- **KPI cards (`frontend/src/components/KpiCard.tsx`)**: Restored complete, untruncated titles (`Window Visibility`, `Latest Day Visibility`, `Organic Share`, `Sponsored Share`, `Observed Stock`, `Weighted Coverage`), aligned card heights (`h-full`), explicit window/date scope labels, accessible per-metric explanation toggles (`?` button with `aria-expanded`), and real daily trend sparklines from `/api/dashboard/summary` (omitting sparklines cleanly for Observed Stock where no daily stock trend exists).
- **Executive Morning Briefing (`frontend/src/App.tsx`)**: Structured into a 4-column card leading with **1. Latest Measured Day** (`23.95%` on `2026-11-14`, `−0.26 pp` vs `11-13` across `144` matched pairs), **2. Matched Window & Key Loss** (`26.45%` avg, `−2.31 pp` matched change, highlighting top keyword loss `energy bar` at `−7.87 pp` with `Brawn` as top peer), **3. Stock Evidence First** (`93.3%` in stock, `18` currently OOS, `116` repeated pairs, `262` conflicts excluded), and **4. Competitor Shift & Next Action** (`8` matched slot losses, top mover summary, and immediate next action), while clearly labeling synthetic QuickShelf demonstration data.
- **Side-by-side 60:40 primary charts (`frontend/src/components/ChartsSection.tsx`)**: Preserved the `3fr : 2fr` desktop row (`1280×800` through `2560×1440`) with strictly matched `410px` card heights, single-row aligned headings, aligned `296px` plot frames, bottom legends, zero-baseline `connectNulls={false}` trend lines, latest-day `ReferenceLine` + `ReferenceDot`, custom tooltips with 1-day delta and ad-dependency breakdown, CSV exports, and modal chart expansion. Highlighted `● Peakfuel` on the Brand Share Comparison axis and bar opacity without altering organic/sponsored color semantics.
- **Keyword gains/losses & store heatmap**: Rendered all 12 keyword Y-axis labels (`interval={0}`), placed negative `pp` labels left of negative bars and positive `pp` labels right of positive bars with dynamic container height (`180px+`, zero blank void beneath the card), aligned the 6-band heatmap legend (`<12%`, `12–20%`, `20–26%`, `26–32%`, `≥32%`, `Unmeasured`) to cell classes from one shared definition (`HEAT_BANDS`), displayed per-store observation coverage alongside organic/sponsored splits, and added a keyboard/hover-accessible store detail bar (`aria-live="polite"`).
- **Tables, priority actions, diagnostics & AI drawer**: Added compact 6-row pagination and non-clipping responsive widths (`scrollWidth <= clientWidth` across all 6 desktop widths) to both Keyword Intelligence and Stock Intelligence tables, prioritized `Out of stock` SKUs first in Stock Intelligence with human-readable status pills (`Out of stock` / `In stock`), added expandable supporting evidence disclosures to Priority Action cards, kept Data Quality diagnostics collapsed by default with all 8 coverage/failure/retry metrics accessible from the header badge, added accessible loading skeletons (`motion-reduce:animate-none`), restored lazy chunk loading for `AskDrawer`, and unified AI Analyst drawer styling.

### Verified screenshots & browser checks

| Viewport | Before (previous pass) | After above the fold | After full page / view |
|---|---|---|---|
| 1280 × 800 | [Before](../evidence/desktop_audit_after_1280.png) | [After](../evidence/final_10_after_1280.png) | [Full page](../evidence/final_10_full_1280.png) |
| 1440 × 900 | [Before](../evidence/desktop_audit_after_1440.png) | [After](../evidence/final_10_after_1440.png) | [Full page](../evidence/final_10_full_1440.png) |
| 1536 × 864 | [Before](../evidence/desktop_audit_after_1536.png) | [After](../evidence/final_10_after_1536.png) | [Charts & Heatmap](../evidence/final_10_charts_heatmap_1440.png) |
| 1728 × 1117 | | [After](../evidence/final_10_after_1728.png) | [Tables](../evidence/final_10_tables_1440.png) |
| 1920 × 1080 | [Before](../evidence/desktop_audit_after_1920.png) | [After](../evidence/final_10_after_1920.png) | [Data Quality open](../evidence/final_10_quality_open.png) |
| 2560 × 1440 | [Before](../evidence/desktop_audit_after_2560.png) | [After](../evidence/final_10_after_2560.png) | [Analyst desktop](../evidence/final_10_analyst_desktop.png) |
| 768 × 1024 | [Before](../evidence/desktop_audit_after_768.png) | [After](../evidence/final_10_after_768.png) | |
| 390 × 844 | [Before](../evidence/desktop_audit_after_390.png) | [After](../evidence/final_10_after_390.png) | [Analyst mobile](../evidence/final_10_analyst_mobile.png) |
| 320 × 844 | | [After](../evidence/final_10_after_320.png) | |

- **Browser & layout assertions ([verification log](../evidence/final_10_browser_verification.json))**: Zero console errors, zero uncaught page errors, zero horizontal page overflow across all nine tested viewports (`320×844` through `2560×1440`), `tableClips` confirmed zero horizontal table clipping across all six desktop widths (`1280×800` through `2560×1440`), equal `410px` height and matching `y` coordinates on side-by-side Row 1 charts at all desktop sizes, all 12 keyword labels rendered without skipping, non-overlapping table headers (`Availability` | `Streak` | `Status`), OOS-first row order, Data Quality panel collapsed on load and toggleable, KPI explanation toggles, series toggles, pagination, store heatmap filtering + reset, action evidence expansion, chart modal `Escape`, and lazy AI Analyst flow.
- **API cross-check**: Rendered DOM values verified to match `/api/dashboard/summary` verbatim (`26.45%` window total, `23.95%` latest day, `25.04%` organic, `1.41%` sponsored, `93.3%` observed stock, `100%` weighted coverage).
- **Accessibility (`axe-core` WCAG 2.2 AA)**: Zero violations across all six audited states (`desktop_1440_overview`, `desktop_1440_quality_open`, `desktop_1440_analyst_open`, `mobile_390_overview`, `mobile_390_analyst_open`, `mobile_320_overview`). Initial contrast (`#059669` text on `#FFFFFF` flagged at `3.76:1`) and button accessible-name mismatch (`label-content-name-mismatch` on store tiles) discovered during the first Axe pass were resolved (`#047857` text contrast `>= 5.4:1` and aligned button labels) and re-verified to zero violations.
- **Remaining limitations**: Manual screen-reader walkthroughs (VoiceOver/NVDA) remain outstanding. During interactive live Analyst verification, the external Gemini API (`gemini-3.1-flash-lite`) returned HTTP 429 and cleanly engaged the tool-grounded deterministic fallback. Part 1 (Zepto) direct HTTP collection remains `0/30` pending approved endpoint access.

## Final premium refinement

The previous submission build is the “before” reference. Both builds use the validated QuickShelf snapshot. The final application packs a labeled, filter-aware morning briefing and six aligned KPIs above a paired 60:40 chart row. The cards measure **410 CSS px** at all six desktop sizes and the headings align within one CSS pixel. At 1280 × 800 the cards extend below the fold and remain fully visible on scroll. The production build keeps the Analyst in a separate lazy-loaded chunk.

The briefing distinguishes the **23.95%** latest measured day, **−0.26 pp** matched daily change and **−2.31 pp** matched window change. It surfaces the largest measured keyword loss and places stock evidence ahead of competitor interpretation. Window-level movement and adjacent-day slot examples are explicitly identified.

Daily and brand charts share emerald organic and muted-purple sponsored series. The ranked competitor bars have a zero baseline. The diverging chart shows each measured keyword, a zero reference and signed percentage-point values. “View chart data” exposes the scoped measurements in native tables, including labels for unmeasured values. Stock issue sorting retains out-of-stock priority, and the table displays measured availability to the source precision. Detailed quality diagnostics start collapsed.

| Viewport | Before overview | After overview | Before full page | After full page |
|---|---|---|---|---|
| 1280 × 800 | [Before](../evidence/premium_before_1280.png) | [After](../evidence/premium_after_1280.png) | [Before full](../evidence/premium_before_full_1280.png) | [After full](../evidence/premium_after_full_1280.png) |
| 1440 × 900 | [Before](../evidence/premium_before_1440.png) | [After](../evidence/premium_after_1440.png) | [Before full](../evidence/premium_before_full_1440.png) | [After full](../evidence/premium_after_full_1440.png) |
| 1536 × 864 | [Before](../evidence/premium_before_1536.png) | [After](../evidence/premium_after_1536.png) | [Before full](../evidence/premium_before_full_1536.png) | [After full](../evidence/premium_after_full_1536.png) |
| 1728 × 1117 | [Before](../evidence/premium_before_1728.png) | [After](../evidence/premium_after_1728.png) | [Before full](../evidence/premium_before_full_1728.png) | [After full](../evidence/premium_after_full_1728.png) |
| 1920 × 1080 | [Before](../evidence/premium_before_1920.png) | [After](../evidence/premium_after_1920.png) | [Before full](../evidence/premium_before_full_1920.png) | [After full](../evidence/premium_after_full_1920.png) |
| 2560 × 1440 | [Before](../evidence/premium_before_2560.png) | [After](../evidence/premium_after_2560.png) | [Before full](../evidence/premium_before_full_2560.png) | [After full](../evidence/premium_after_full_2560.png) |
| 768 × 1024 | [Before](../evidence/premium_before_768.png) | [After](../evidence/premium_after_768.png) |  |  |
| 390 × 844 | [Before](../evidence/premium_before_390.png) | [After](../evidence/premium_after_390.png) |  |  |
| 320 × 800 | [Before](../evidence/premium_before_320.png) | [After](../evidence/premium_after_320.png) |  |  |

[Primary charts](../evidence/premium_primary_charts.png) · [Keyword chart](../evidence/premium_keyword_chart.png) · [Store heatmap](../evidence/premium_heatmap.png) · [Intelligence tables](../evidence/premium_tables.png) · [Expanded quality diagnostics](../evidence/premium_quality.png) · [Desktop Analyst](../evidence/premium_analyst.png) · [Mobile Analyst](../evidence/premium_analyst_mobile.png)

The measured layout checks recorded zero horizontal document overflow and no console or page errors across the nine sizes. The full backend suite passed 27/27, the Markdown and numerical display suite passed 6/6, the production build passed, and deterministic AI scored 30/30 at 15.2 ms mean. The tooltip, export and data-table measurements use the scoped API. Axe recorded zero violations in six tested overview and Analyst views at 1440, 390 and 320 px. Browser fixtures also verified loading, recoverable HTTP 503, scope retention and shortcuts. Heatmap checks compared 48 store observations across four measured scopes. [Loading and retry](../evidence/premium_ui_states.txt) · [Heatmap verification](../evidence/premium_heatmap_verification.txt)

Manual screen-reader testing and a timed test with brand managers remain outstanding. [Layout measurements](../evidence/premium_layout_verification.json) · [Interaction and accessibility checks](../evidence/premium_interactions.json)

The existing Render deployment returned HTTP 200 for the dashboard and HTTP 404 for the checked environment file, assignment inputs, AI transcripts and submission archive paths. The updated build was tested locally and awaits publication approval. [Public status checks](../evidence/premium_render_status.txt)
