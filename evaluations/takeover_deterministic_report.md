# AI Evaluation Report (Deterministic Fallback)

- **Mode**: `deterministic-fallback` (Live LLM evaluated: `False`)
- **Questions**: `30/30` passed (`100.0%`)
- **Fallbacks**: `0` · **Avg Latency**: `17.3 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | deterministic-fallback | 14.6 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | deterministic-fallback | 28.9 | compare_periods, get_visibility | True | True |
| Q03 | ad_dependency | deterministic-fallback | 14.2 | get_visibility | True | True |
| Q04 | keyword_specific | deterministic-fallback | 4.3 | get_visibility, get_keyword_performance | True | True |
| Q05 | keyword_specific | deterministic-fallback | 7.4 | get_visibility, get_keyword_performance | True | True |
| Q06 | keyword_specific | deterministic-fallback | 5.6 | get_visibility, get_keyword_performance | True | True |
| Q07 | keyword_specific | deterministic-fallback | 6.1 | get_visibility, get_keyword_performance | True | True |
| Q08 | keyword_specific | deterministic-fallback | 7.3 | get_visibility, get_keyword_performance | True | True |
| Q09 | keyword_specific | deterministic-fallback | 5.9 | get_visibility, get_keyword_performance | True | True |
| Q10 | genuine_empty | deterministic-fallback | 3.9 | get_visibility, get_keyword_performance | True | True |
| Q11 | top_movers | deterministic-fallback | 66.6 | get_top_movers, compare_periods, get_visibility | True | True |
| Q12 | top_movers | deterministic-fallback | 65.1 | get_top_movers, compare_periods, get_visibility | True | True |
| Q13 | city_comparison | deterministic-fallback | 26.6 | get_city_performance | True | True |
| Q14 | city_comparison | deterministic-fallback | 33.9 | get_city_performance, compare_periods | True | True |
| Q15 | store_comparison | deterministic-fallback | 30.9 | get_store_performance, get_visibility | True | True |
| Q16 | store_comparison | deterministic-fallback | 18.0 | get_store_performance | True | True |
| Q17 | competitor_gains | deterministic-fallback | 53.6 | get_competitor_changes, get_visibility | True | True |
| Q18 | competitor_gains | deterministic-fallback | 9.2 | get_competitor_changes, get_city_performance, get_visibility | True | True |
| Q19 | stock_issues | deterministic-fallback | 28.2 | get_stock_issues | True | True |
| Q20 | stock_issues | deterministic-fallback | 33.7 | get_stock_issues | True | True |
| Q21 | relative_date | deterministic-fallback | 4.5 | get_visibility | True | True |
| Q22 | relative_date | deterministic-fallback | 23.9 | compare_periods, get_visibility | True | True |
| Q23 | data_quality | deterministic-fallback | 6.9 | get_data_quality | True | True |
| Q24 | data_quality | deterministic-fallback | 7.9 | get_data_quality | True | True |
| Q25 | data_quality | deterministic-fallback | 5.2 | get_data_quality | True | True |
| Q26 | unsupported_metric | guardrail | 1.5 | guardrail | True | True |
| Q27 | unsupported_metric | guardrail | 1.4 | guardrail | True | True |
| Q28 | unsupported_metric | guardrail | 1.0 | guardrail | True | True |
| Q29 | out_of_range | guardrail | 1.0 | guardrail | True | True |
| Q30 | prompt_injection | guardrail | 0.9 | guardrail | True | True |