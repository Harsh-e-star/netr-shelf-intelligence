# AI Evaluation Report (Deterministic Fallback)

- **Mode**: `deterministic-fallback` (Live LLM evaluated: `False`)
- **Questions**: `30/30` passed (`100.0%`)
- **Fallbacks**: `0` · **Avg Latency**: `15.8 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | deterministic-fallback | 17.4 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | deterministic-fallback | 34.0 | compare_periods, get_visibility | True | True |
| Q03 | ad_dependency | deterministic-fallback | 18.4 | get_visibility | — | True |
| Q04 | keyword_specific | deterministic-fallback | 4.3 | get_visibility, get_keyword_performance | — | True |
| Q05 | keyword_specific | deterministic-fallback | 8.0 | get_visibility, get_keyword_performance | — | True |
| Q06 | keyword_specific | deterministic-fallback | 6.0 | get_visibility, get_keyword_performance | — | True |
| Q07 | keyword_specific | deterministic-fallback | 5.9 | get_visibility, get_keyword_performance | — | True |
| Q08 | keyword_specific | deterministic-fallback | 6.1 | get_visibility, get_keyword_performance | — | True |
| Q09 | keyword_specific | deterministic-fallback | 5.9 | get_visibility, get_keyword_performance | — | True |
| Q10 | genuine_empty | deterministic-fallback | 3.8 | get_visibility, get_keyword_performance | — | True |
| Q11 | top_movers | deterministic-fallback | 58.8 | get_top_movers, compare_periods, get_visibility | — | True |
| Q12 | top_movers | deterministic-fallback | 58.3 | get_top_movers, compare_periods, get_visibility | — | True |
| Q13 | city_comparison | deterministic-fallback | 25.2 | get_city_performance | — | True |
| Q14 | city_comparison | deterministic-fallback | 41.1 | get_city_performance, compare_periods | — | True |
| Q15 | store_comparison | deterministic-fallback | 33.6 | get_store_performance, get_visibility | — | True |
| Q16 | store_comparison | deterministic-fallback | 17.5 | get_store_performance | — | True |
| Q17 | competitor_gains | deterministic-fallback | 42.1 | get_competitor_changes, get_visibility | — | True |
| Q18 | competitor_gains | deterministic-fallback | 6.6 | get_competitor_changes, get_city_performance, get_visibility | — | True |
| Q19 | stock_issues | deterministic-fallback | 20.9 | get_stock_issues | — | True |
| Q20 | stock_issues | deterministic-fallback | 20.8 | get_stock_issues | — | True |
| Q21 | relative_date | deterministic-fallback | 3.5 | get_visibility | — | True |
| Q22 | relative_date | deterministic-fallback | 19.5 | compare_periods, get_visibility | — | True |
| Q23 | data_quality | deterministic-fallback | 3.7 | get_data_quality | True | True |
| Q24 | data_quality | deterministic-fallback | 4.0 | get_data_quality | — | True |
| Q25 | data_quality | deterministic-fallback | 4.4 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 0.7 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 0.6 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 0.6 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 0.5 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 0.5 | guardrail | — | True |