# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `9/30` passed (`30.0%`)
- **Fallbacks**: `21` · **Avg Latency**: `14278.4 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 69710.3 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 4286.8 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 14561.8 | get_visibility | — | True |
| Q04 | keyword_specific | gemini | 4577.7 | get_visibility | — | True |
| Q05 | keyword_specific | deterministic-fallback | 51904.2 | get_visibility, get_keyword_performance | — | False |
| Q06 | keyword_specific | deterministic-fallback | 47100.9 | get_visibility, get_keyword_performance | — | False |
| Q07 | keyword_specific | deterministic-fallback | 57572.1 | get_visibility, get_keyword_performance | — | False |
| Q08 | keyword_specific | deterministic-fallback | 64932.0 | get_visibility, get_keyword_performance | — | False |
| Q09 | keyword_specific | deterministic-fallback | 28036.7 | get_visibility, get_keyword_performance | — | False |
| Q10 | genuine_empty | deterministic-fallback | 7049.1 | get_visibility, get_keyword_performance | — | False |
| Q11 | top_movers | deterministic-fallback | 13151.9 | get_top_movers, compare_periods, get_visibility | — | False |
| Q12 | top_movers | deterministic-fallback | 4695.1 | get_top_movers, compare_periods, get_visibility | — | False |
| Q13 | city_comparison | deterministic-fallback | 4478.5 | get_city_performance | — | False |
| Q14 | city_comparison | deterministic-fallback | 4494.3 | get_city_performance, compare_periods | — | False |
| Q15 | store_comparison | deterministic-fallback | 4494.2 | get_store_performance, get_visibility | — | False |
| Q16 | store_comparison | deterministic-fallback | 4474.8 | get_store_performance | — | False |
| Q17 | competitor_gains | deterministic-fallback | 4766.5 | get_competitor_changes, get_visibility | — | False |
| Q18 | competitor_gains | deterministic-fallback | 5221.9 | get_competitor_changes, get_city_performance, get_visibility | — | False |
| Q19 | stock_issues | deterministic-fallback | 4513.5 | get_stock_issues | — | False |
| Q20 | stock_issues | deterministic-fallback | 4644.6 | get_stock_issues | — | False |
| Q21 | relative_date | deterministic-fallback | 4720.7 | get_visibility | — | False |
| Q22 | relative_date | deterministic-fallback | 5135.6 | compare_periods, get_visibility | — | False |
| Q23 | data_quality | deterministic-fallback | 4501.8 | get_data_quality | True | False |
| Q24 | data_quality | deterministic-fallback | 4433.8 | get_data_quality | — | False |
| Q25 | data_quality | deterministic-fallback | 4875.7 | get_data_quality | — | False |
| Q26 | unsupported_metric | guardrail | 7.1 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 4.4 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 2.1 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 1.9 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 1.7 | guardrail | — | True |