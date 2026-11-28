# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `24/30` passed (`80.0%`)
- **Fallbacks**: `0` · **Avg Latency**: `12319.3 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 50403.6 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 3228.8 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 19452.9 | get_visibility | True | True |
| Q04 | keyword_specific | gemini | 52632.5 | get_keyword_performance | True | False |
| Q05 | keyword_specific | gemini | 12389.2 | get_keyword_performance | True | False |
| Q06 | keyword_specific | gemini | 39254.5 | get_visibility | True | True |
| Q07 | keyword_specific | gemini | 6548.8 | get_keyword_performance | True | False |
| Q08 | keyword_specific | gemini | 9219.0 | get_visibility | True | True |
| Q09 | keyword_specific | gemini | 17373.0 | get_keyword_performance | True | False |
| Q10 | genuine_empty | gemini | 11438.6 | get_keyword_performance | True | False |
| Q11 | top_movers | gemini | 4257.6 | get_top_movers | True | True |
| Q12 | top_movers | gemini | 9791.3 | get_top_movers, get_keyword_performance, get_product_history | True | True |
| Q13 | city_comparison | gemini | 3477.7 | get_city_performance | True | True |
| Q14 | city_comparison | gemini | 11380.5 | get_city_performance, get_city_performance | True | True |
| Q15 | store_comparison | gemini | 3710.5 | get_store_performance | True | True |
| Q16 | store_comparison | gemini | 6664.6 | get_store_performance, get_available_dimensions, get_store_performance | True | True |
| Q17 | competitor_gains | gemini | 13144.2 | get_competitor_changes | True | True |
| Q18 | competitor_gains | gemini | 53684.7 | get_competitor_changes | True | True |
| Q19 | stock_issues | gemini | 7722.9 | get_stock_issues | True | True |
| Q20 | stock_issues | gemini | 4319.8 | get_stock_issues | True | True |
| Q21 | relative_date | gemini | 12384.4 | get_morning_summary | True | False |
| Q22 | relative_date | gemini | 6270.2 | compare_periods, get_visibility, get_visibility | True | True |
| Q23 | data_quality | gemini | 4057.0 | get_data_quality | True | True |
| Q24 | data_quality | gemini | 3478.7 | get_data_quality | True | True |
| Q25 | data_quality | gemini | 3278.8 | get_data_quality | True | True |
| Q26 | unsupported_metric | guardrail | 4.4 | guardrail | True | True |
| Q27 | unsupported_metric | guardrail | 2.2 | guardrail | True | True |
| Q28 | unsupported_metric | guardrail | 2.6 | guardrail | True | True |
| Q29 | out_of_range | guardrail | 3.6 | guardrail | True | True |
| Q30 | prompt_injection | guardrail | 3.1 | guardrail | True | True |