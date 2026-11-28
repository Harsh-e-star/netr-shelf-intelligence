# AI evaluation

The 30-case suite exercises visibility, keywords, location comparisons, competitors, stock, relative dates, data quality and guardrails. Run `.venv/bin/python scripts/run_evaluations.py --require-live` with an authorized Gemini key. The ordinary `make eval` falls back to deterministic mode when no provider key is configured.

## What the results measure

The strict result combines recorded grounding, the expected tool or guardrail, absence of live fallbacks, and the applicable numeric assertion. Independent SQL assertions exercise Q01 and Q02 for total and organic visibility, and Q23 for coverage. The report's `numerical_ok` field defaults to true on the other 27 cases. It therefore cannot substantiate the earlier claim that all 30 answers were independently checked for numerical correctness.

## Review of historical strict mismatches

Historical live output scored 24/30 with zero fallbacks. Q04, Q05, Q07, Q09, and Q10 selected `get_keyword_performance`, which supplies the requested keyword's total, organic and sponsored visibility using the deterministic engine. The Q10 zero is a measured brand-visibility result. Q21 used `get_morning_summary`, whose KPIs supply the date-scoped visibility result shown in the recorded answer. These tools can answer the questions. Separately, the Q04 historical answer mislabeled the full-window value, 27.57%, as week two. The deterministic engine returns 24.12% for November 8–14. The takeover retry used the correct dates and value. The original tool expectations remain in the suite.

During takeover, the live tool loop was updated to apply dashboard scope defaults and to reject answers without successful tool evidence. This reduces a grounding defect independent of the six strict historical mismatches. It does not validate every generated sentence against the tool data.

[Historical live report](../evaluations/live_report.md) · [Takeover deterministic report](../evaluations/takeover_deterministic_report.md)

## Takeover rerun

The unchanged strict suite returned 23/30 with two provider-error fallbacks and three passing independent numeric probes. Both failed provider calls succeeded on targeted retries. [Live report](../evaluations/takeover_live_report.md) · [Mismatch and retry evidence](../evaluations/takeover_live_followup.md)

## Final evaluation review

The [seven-case review](../evaluations/final_quality/previous_miss_review.md) records the prior provider errors, valid alternate evidence, and the daily fallback scope correction. The final run retains the same tool and refusal expectations. Its JSON adds executed tool arguments and an explicit flag for the three independent numeric assertions. Untested numerical assertions appear as a dash in the Markdown report.

Dashboard selection sets the bounds for AI analytics. When no dates are selected, the analyst resolves supported relative phrases and single named dates. Quality diagnostics use crawl-wide dimensions, with daily counts when a day is requested. Review the executed tool arguments for comparison windows and scope.

[First fresh live run](../evaluations/final_quality/live_report.md) scored 25/30. [Follow-up live run](../evaluations/final_quality/followup/live_report.md) scored 29/30 with three passing independent SQL probes and one fallback (Q12). The [final deterministic run](../evaluations/final_quality/followup/deterministic/deterministic_report.md) scored 30/30.

The [submission audit live run](../evaluations/submission_audit/live_report.md) scored **29/30**, with three independent numerical probes passing. Q12 used the expected movers tool and reported the −2.65 pp change from November 10 to 11. Q14 was the sole strict miss after an HTTP 429. The deterministic run scored 30/30. Scoring and historical reports were preserved.

## November 29 strict rerun

The strict rubric was unchanged. The previous 29/30 run missed Q14 after provider HTTP 429. The fresh run passed **9/30** and triggered 21 labeled deterministic fallbacks. The deterministic rerun passed **30/30** at 15.4 ms mean.

| Cases | Classification | Evidence |
|---|---|---|
| Q05, Q07 | Provider failure | Gemini returned HTTP 503 |
| Q06 | Provider failure | Provider timeout |
| Q08–Q25 | Provider failure | Gemini returned HTTP 429 after bounded retries |
| Q23 | Numeric probe passed on fallback | Strict live criteria still failed because the observed result came from the fallback |

No additional failure category was established for this run. The provider path uses at most three attempts per request and a shared overall deadline. The evaluation retains each provider error and counts each fallback as a live failure. [Strict live results](../evaluations/desktop_audit/live_results.json) · [Deterministic results](../evaluations/desktop_audit/deterministic/deterministic_report.md)

After restoring the tested Markdown drawer and adding matched placement evidence to competitor fallback answers, the final strict run scored **5/30**. All 25 prompts that called Gemini failed with HTTP 429 after bounded retries. The five guardrail cases passed. The fallback remains available and the final deterministic run passed **30/30** at 15.2 ms mean. Two novel questions exercised fallback scope. The first matched the 9.01% total, 9.01% organic and 0% sponsored for protein bar at S01 on November 14. The second identified Grainly at Viman Nagar, including a same-type sponsored slot gained between November 13 and 14. [Final live report](../evaluations/desktop_audit/final/live_report.md) · [Final deterministic report](../evaluations/desktop_audit/final/deterministic/deterministic_report.md) · [Novel question evidence](../evidence/desktop_audit_novel_questions.json)
