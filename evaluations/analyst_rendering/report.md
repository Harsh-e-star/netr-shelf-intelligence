# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `28/30` passed (`93.3%`)
- **Fallbacks**: `1` · **Avg Latency**: `11477.1 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 20500.7 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 14250.6 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 30884.3 | get_visibility | — | True |
| Q04 | keyword_specific | gemini | 4283.6 | get_visibility | — | True |
| Q05 | keyword_specific | gemini | 40540.5 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q06 | keyword_specific | gemini | 14515.3 | get_visibility | — | True |
| Q07 | keyword_specific | gemini | 26630.6 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q08 | keyword_specific | gemini | 8446.7 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q09 | keyword_specific | gemini | 7755.7 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q10 | genuine_empty | gemini | 30216.5 | get_visibility, get_competitor_changes | — | True |
| Q11 | top_movers | gemini | 5471.5 | get_top_movers | — | True |
| Q12 | top_movers | deterministic-fallback | 19049.2 | get_top_movers, compare_periods, get_visibility | — | False |
| Q13 | city_comparison | gemini | 5180.3 | get_city_performance | — | True |
| Q14 | city_comparison | gemini | 4198.4 | get_city_performance, get_city_performance | — | True |
| Q15 | store_comparison | gemini | 10023.1 | get_store_performance | — | True |
| Q16 | store_comparison | gemini | 16081.6 | get_store_performance | — | True |
| Q17 | competitor_gains | gemini | 4755.8 | get_competitor_changes | — | True |
| Q18 | competitor_gains | gemini | 4887.1 | get_competitor_changes | — | True |
| Q19 | stock_issues | gemini | 20204.1 | get_stock_issues | — | True |
| Q20 | stock_issues | gemini | 7712.9 | get_stock_issues | — | True |
| Q21 | relative_date | gemini | 24175.8 | get_morning_summary | — | False |
| Q22 | relative_date | gemini | 5241.2 | compare_periods | — | True |
| Q23 | data_quality | gemini | 6474.5 | get_data_quality | True | True |
| Q24 | data_quality | gemini | 7838.7 | get_data_quality | — | True |
| Q25 | data_quality | gemini | 4978.3 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 5.4 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 3.1 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 2.7 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 3.3 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 2.1 | guardrail | — | True |