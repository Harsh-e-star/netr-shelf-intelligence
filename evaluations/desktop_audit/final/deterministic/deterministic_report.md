# AI Evaluation Report (Deterministic Fallback)

- **Mode**: `deterministic-fallback` (Live LLM evaluated: `False`)
- **Questions**: `30/30` passed (`100.0%`)
- **Fallbacks**: `0` · **Avg Latency**: `15.2 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | deterministic-fallback | 19.3 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | deterministic-fallback | 26.9 | compare_periods, get_visibility | True | True |
| Q03 | ad_dependency | deterministic-fallback | 16.6 | get_visibility | — | True |
| Q04 | keyword_specific | deterministic-fallback | 5.6 | get_visibility, get_keyword_performance | — | True |
| Q05 | keyword_specific | deterministic-fallback | 7.9 | get_visibility, get_keyword_performance | — | True |
| Q06 | keyword_specific | deterministic-fallback | 6.4 | get_visibility, get_keyword_performance | — | True |
| Q07 | keyword_specific | deterministic-fallback | 7.6 | get_visibility, get_keyword_performance | — | True |
| Q08 | keyword_specific | deterministic-fallback | 6.6 | get_visibility, get_keyword_performance | — | True |
| Q09 | keyword_specific | deterministic-fallback | 7.0 | get_visibility, get_keyword_performance | — | True |
| Q10 | genuine_empty | deterministic-fallback | 5.5 | get_visibility, get_keyword_performance | — | True |
| Q11 | top_movers | deterministic-fallback | 64.0 | get_top_movers, compare_periods, get_visibility | — | True |
| Q12 | top_movers | deterministic-fallback | 60.0 | get_top_movers, compare_periods, get_visibility | — | True |
| Q13 | city_comparison | deterministic-fallback | 20.2 | get_city_performance | — | True |
| Q14 | city_comparison | deterministic-fallback | 28.2 | get_city_performance, compare_periods | — | True |
| Q15 | store_comparison | deterministic-fallback | 26.4 | get_store_performance, get_visibility | — | True |
| Q16 | store_comparison | deterministic-fallback | 4.4 | get_store_performance | — | True |
| Q17 | competitor_gains | deterministic-fallback | 46.0 | get_competitor_changes, get_visibility | — | True |
| Q18 | competitor_gains | deterministic-fallback | 7.9 | get_competitor_changes, get_city_performance, get_visibility | — | True |
| Q19 | stock_issues | deterministic-fallback | 22.1 | get_stock_issues | — | True |
| Q20 | stock_issues | deterministic-fallback | 21.6 | get_stock_issues | — | True |
| Q21 | relative_date | deterministic-fallback | 4.5 | get_visibility | — | True |
| Q22 | relative_date | deterministic-fallback | 19.5 | compare_periods, get_visibility | — | True |
| Q23 | data_quality | deterministic-fallback | 4.8 | get_data_quality | True | True |
| Q24 | data_quality | deterministic-fallback | 4.4 | get_data_quality | — | True |
| Q25 | data_quality | deterministic-fallback | 4.4 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 1.3 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 1.3 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 1.3 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 1.3 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 1.5 | guardrail | — | True |