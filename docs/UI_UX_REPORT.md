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
