# AI Evaluation Report (Deterministic Fallback)

- **Mode**: `deterministic-fallback` (Live LLM evaluated: `False`)
- **Questions**: `30/30` passed (`100.0%`)
- **Fallbacks**: `0` · **Avg Latency**: `12.9 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | deterministic-fallback | 16.7 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | deterministic-fallback | 23.5 | compare_periods, get_visibility | True | True |
| Q03 | ad_dependency | deterministic-fallback | 15.4 | get_visibility | — | True |
| Q04 | keyword_specific | deterministic-fallback | 4.0 | get_visibility, get_keyword_performance | — | True |
| Q05 | keyword_specific | deterministic-fallback | 6.1 | get_visibility, get_keyword_performance | — | True |
| Q06 | keyword_specific | deterministic-fallback | 5.1 | get_visibility, get_keyword_performance | — | True |
| Q07 | keyword_specific | deterministic-fallback | 6.1 | get_visibility, get_keyword_performance | — | True |
| Q08 | keyword_specific | deterministic-fallback | 5.8 | get_visibility, get_keyword_performance | — | True |
| Q09 | keyword_specific | deterministic-fallback | 5.7 | get_visibility, get_keyword_performance | — | True |
| Q10 | genuine_empty | deterministic-fallback | 3.8 | get_visibility, get_keyword_performance | — | True |
| Q11 | top_movers | deterministic-fallback | 49.3 | get_top_movers, compare_periods, get_visibility | — | True |
| Q12 | top_movers | deterministic-fallback | 46.5 | get_top_movers, compare_periods, get_visibility | — | True |
| Q13 | city_comparison | deterministic-fallback | 18.6 | get_city_performance | — | True |
| Q14 | city_comparison | deterministic-fallback | 28.1 | get_city_performance, compare_periods | — | True |
| Q15 | store_comparison | deterministic-fallback | 24.5 | get_store_performance, get_visibility | — | True |
| Q16 | store_comparison | deterministic-fallback | 3.3 | get_store_performance | — | True |
| Q17 | competitor_gains | deterministic-fallback | 44.1 | get_competitor_changes, get_visibility | — | True |
| Q18 | competitor_gains | deterministic-fallback | 6.8 | get_competitor_changes, get_city_performance, get_visibility | — | True |
| Q19 | stock_issues | deterministic-fallback | 20.3 | get_stock_issues | — | True |
| Q20 | stock_issues | deterministic-fallback | 20.5 | get_stock_issues | — | True |
| Q21 | relative_date | deterministic-fallback | 3.4 | get_visibility | — | True |
| Q22 | relative_date | deterministic-fallback | 18.2 | compare_periods, get_visibility | — | True |
| Q23 | data_quality | deterministic-fallback | 3.4 | get_data_quality | True | True |
| Q24 | data_quality | deterministic-fallback | 3.5 | get_data_quality | — | True |
| Q25 | data_quality | deterministic-fallback | 3.3 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 0.5 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 0.5 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 0.5 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 0.5 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 0.5 | guardrail | — | True |