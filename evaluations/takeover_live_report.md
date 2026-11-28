# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `23/30` passed (`76.7%`)
- **Fallbacks**: `2` · **Avg Latency**: `10305.6 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 6993.7 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 7531.6 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 3368.4 | get_visibility | True | True |
| Q04 | keyword_specific | deterministic-fallback | 101833.9 | get_visibility, get_keyword_performance | True | False |
| Q05 | keyword_specific | gemini | 3144.7 | get_keyword_performance | True | False |
| Q06 | keyword_specific | gemini | 9464.2 | get_visibility | True | True |
| Q07 | keyword_specific | gemini | 33065.7 | get_keyword_performance | True | False |
| Q08 | keyword_specific | gemini | 3545.2 | get_visibility | True | True |
| Q09 | keyword_specific | gemini | 31227.1 | get_keyword_performance | True | False |
| Q10 | genuine_empty | gemini | 3759.7 | get_keyword_performance | True | False |
| Q11 | top_movers | gemini | 3971.0 | get_top_movers | True | True |
| Q12 | top_movers | gemini | 6079.2 | get_top_movers, get_keyword_performance, get_product_history | True | True |
| Q13 | city_comparison | gemini | 3391.2 | get_city_performance | True | True |
| Q14 | city_comparison | gemini | 4238.8 | get_city_performance, get_city_performance | True | True |
| Q15 | store_comparison | gemini | 3823.3 | get_store_performance | True | True |
| Q16 | store_comparison | gemini | 9975.4 | get_store_performance, get_available_dimensions, get_store_performance | True | True |
| Q17 | competitor_gains | gemini | 10436.8 | get_competitor_changes | True | True |
| Q18 | competitor_gains | gemini | 13880.7 | get_competitor_changes | True | True |
| Q19 | stock_issues | gemini | 4629.8 | get_stock_issues | True | True |
| Q20 | stock_issues | gemini | 5029.8 | get_stock_issues | True | True |
| Q21 | relative_date | gemini | 3734.3 | get_morning_summary | True | False |
| Q22 | relative_date | gemini | 10645.3 | compare_periods, get_visibility, get_visibility | True | True |
| Q23 | data_quality | gemini | 7269.7 | get_data_quality | True | True |
| Q24 | data_quality | deterministic-fallback | 10207.7 | get_data_quality | True | False |
| Q25 | data_quality | gemini | 7904.2 | get_data_quality | True | True |
| Q26 | unsupported_metric | guardrail | 4.5 | guardrail | True | True |
| Q27 | unsupported_metric | guardrail | 3.8 | guardrail | True | True |
| Q28 | unsupported_metric | guardrail | 3.0 | guardrail | True | True |
| Q29 | out_of_range | guardrail | 3.1 | guardrail | True | True |
| Q30 | prompt_injection | guardrail | 2.2 | guardrail | True | True |