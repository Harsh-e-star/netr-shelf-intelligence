# Live Gemini follow-up

The [30-case live rerun](takeover_live_report.md) passed 23/30 under the original strict criteria. Q01, Q02, and Q23 passed the independent SQL assertions. Among the 25 analytical cases, 23 used successful Gemini tools and two used deterministic fallback. The five guardrail cases passed.

- **Q04** fell back after an upstream read timeout. On a separate live retry, both provider calls returned HTTP 200 and `get_keyword_performance` returned 24.12% for November 8–14. The historical live answer reported 27.57% while labeling it November 8–14. That value belongs to November 1–14. The retry used the correct dates and value. The strict expectation remains `get_visibility`.
- **Q24** fell back after a provider HTTP error. On a separate retry, both provider calls returned HTTP 200 and Gemini selected the expected `get_data_quality` tool.
- **Q05, Q07, Q09, Q10 and Q21** used valid alternate tools. The original strict results are preserved.

The two retries are supplemental evidence. The full run score remains 23/30 with two fallbacks.
