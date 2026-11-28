# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `29/30` passed (`96.7%`)
- **Fallbacks**: `1` · **Avg Latency**: `13978.5 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 9204.2 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 38921.6 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 12322.2 | get_visibility | — | True |
| Q04 | keyword_specific | gemini | 8949.0 | get_visibility | — | True |
| Q05 | keyword_specific | gemini | 21717.5 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q06 | keyword_specific | gemini | 14555.6 | get_visibility | — | True |
| Q07 | keyword_specific | gemini | 19076.7 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q08 | keyword_specific | gemini | 45921.9 | get_visibility, compare_periods, get_keyword_performance | — | True |
| Q09 | keyword_specific | gemini | 19600.8 | get_visibility, compare_periods, get_competitor_changes | — | True |
| Q10 | genuine_empty | gemini | 8765.2 | get_visibility, get_competitor_changes | — | True |
| Q11 | top_movers | gemini | 9781.6 | get_top_movers | — | True |
| Q12 | top_movers | gemini | 7161.7 | get_top_movers | — | True |
| Q13 | city_comparison | gemini | 19203.3 | get_city_performance | — | True |
| Q14 | city_comparison | deterministic-fallback | 4993.8 | get_city_performance, compare_periods | — | False |
| Q15 | store_comparison | gemini | 8803.5 | get_store_performance | — | True |
| Q16 | store_comparison | gemini | 8510.9 | get_store_performance | — | True |
| Q17 | competitor_gains | gemini | 28471.0 | get_competitor_changes | — | True |
| Q18 | competitor_gains | gemini | 9397.4 | get_competitor_changes | — | True |
| Q19 | stock_issues | gemini | 20839.4 | get_stock_issues | — | True |
| Q20 | stock_issues | gemini | 10285.2 | get_stock_issues | — | True |
| Q21 | relative_date | gemini | 33222.9 | get_visibility | — | True |
| Q22 | relative_date | gemini | 17102.5 | compare_periods | — | True |
| Q23 | data_quality | gemini | 12768.7 | get_data_quality | True | True |
| Q24 | data_quality | gemini | 11341.4 | get_data_quality | — | True |
| Q25 | data_quality | gemini | 18404.8 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 14.5 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 7.5 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 4.0 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 2.9 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 1.9 | guardrail | — | True |