# Review of the seven misses in the 23/30 live run

Results below refer to the preserved [takeover live results](../takeover_live_results.json). A tool can have adequate evidence and still miss the suite's expected-tool check.

| Case | Classification | Evidence and disposition |
|---|---|---|
| Q04 · protein bar this week | Provider failure | Gemini raised a read timeout. The deterministic response used November 8–14 and reported 24.12%. Separately, the earlier 24/30 live run mislabeled the 27.57% full-window result as week two. Resolved relative dates now take precedence for single-period tools. |
| Q05 · peanut butter | Valid alternative tool selection | Keyword performance returned 31.96% total, matching the scoped visibility computation. The expected tool remains `get_visibility`. |
| Q07 · muesli | Valid alternative tool selection | Keyword performance reported the organic and sponsored values of 27.53% and 1.81%. Total visibility for the scope was 29.33% before component rounding. |
| Q09 · energy bar | Valid alternative tool selection | Keyword performance returned 34.87% total, matching the scoped visibility computation. |
| Q10 · matcha powder | Valid alternative tool selection | 0% Peakfuel visibility was measured across 168 eligible observations, including legitimate empty searches. Coverage distinguishes measured zero from unavailable data. |
| Q21 · yesterday | Valid alternative tool selection | Morning summary returned 24.21% for November 13, matching the visibility tool for that day. Its scope and answer preview were consistent. |
| Q24 · November 10 quality | Provider failure, with incorrect filter scope in the fallback | The saved report records an HTTP status error without the code. A follow-up returned HTTP 200 on both calls. The old fallback displayed crawl-wide counts for a day-specific question. The fallback now uses the requested day's count when available, with an explicit all-stores/all-keywords label. |

The five alternative selections also expose evaluation ambiguity because the prompts allow more than one evidence-producing tool. No strict expectations were changed. The retained answer previews support the classifications above and are insufficient for a claim about every sentence that Gemini generated. No evidence of a grounding failure was recorded for these seven cases.

## Provider retry handling

Both providers share three attempts per HTTP call inside an 85-second wall-time budget for the full tool loop. Each attempt is capped at 25 seconds. The policy retries transient timeout and connection errors and HTTP 408, 429, 500, 502, 503 and 504. It honors standard Retry-After values if the wait fits within the remaining budget. A permanent HTTP failure falls back immediately and records the status code without request content. Exhausting tool rounds also produces a labeled fallback. Gemini's API key is supplied in the request header.

Mock transport tests cover transient HTTP and read errors, a successful Retry-After retry, an exhausted series, and permanent errors. The browser's 100-second request deadline leaves time for the server to return its fallback.

## Independent week-two check

A query over validated first-screen positions sampled November 8–14 inclusive for Peakfuel on protein bar. Across 84 eligible store-day observations, recomputing the eight-position rank weights produced **24.12%**. The deterministic API agrees, with 23.66% organic and 0.47% sponsored before total rounding.

## First fresh strict run

The [first fresh run](live_report.md) scored **25/30** and passed all seven cases reviewed above. Its five misses were fallback responses. Q06 exhausted HTTP 429 retries, Q20 exhausted HTTP 503 retries, Q22 timed out, and Q12 and Q16 reached the tool-round limit. All three independent numeric probes passed.

The assistant now has one synthesis turn after its three evidence-gathering turns, within the same 85-second budget. That turn has tool calls disabled. Named-store lookups resolve recognized store names in the metadata when the dashboard has no selected store, so an answer such as the Koramangala fallback uses a single store. Regression tests cover the forced synthesis turn and named-store scope. A separate follow-up run evaluates these changes.

## Follow-up strict run

The [follow-up run](followup/live_report.md) scored **29/30** with **3/3 independent SQL probes** and one labeled fallback. All seven original misses passed again. Q16 returned 26.57% for the resolved Koramangala store (S01). Q04 again returned 24.12% for November 8–14. Q24 used the daily quality evidence for November 10.

Q12, which asks when the largest visibility decline began, remained a strict miss. The live tool loop ended with a runtime error and used deterministic fallback. The result records ranked period changes and should not be taken as an independently verified onset date. Both fresh run artifacts are preserved.
