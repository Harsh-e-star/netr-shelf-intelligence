# AI Evaluation Report

- **Mode**: `deterministic-fallback` (Live LLM evaluated: `False`)
- **Questions**: `30/30` passed (`100.0%`)

| ID | Category | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|
| Q01 | visibility_summary | get_visibility | True | True |
| Q02 | organic_vs_sponsored | compare_periods, get_visibility | True | True |
| Q03 | ad_dependency | get_visibility | True | True |
| Q04 | keyword_specific | get_visibility, get_keyword_performance | True | True |
| Q05 | keyword_specific | get_visibility, get_keyword_performance | True | True |
| Q06 | keyword_specific | get_visibility, get_keyword_performance | True | True |
| Q07 | keyword_specific | get_visibility, get_keyword_performance | True | True |
| Q08 | keyword_specific | get_visibility, get_keyword_performance | True | True |
| Q09 | keyword_specific | get_visibility, get_keyword_performance | True | True |
| Q10 | genuine_empty | get_visibility, get_keyword_performance | True | True |
| Q11 | top_movers | get_top_movers, compare_periods, get_visibility | True | True |
| Q12 | top_movers | get_top_movers, compare_periods, get_visibility | True | True |
| Q13 | city_comparison | get_city_performance | True | True |
| Q14 | city_comparison | get_city_performance, compare_periods | True | True |
| Q15 | store_comparison | get_store_performance, get_visibility | True | True |
| Q16 | store_comparison | get_store_performance | True | True |
| Q17 | competitor_gains | get_competitor_changes, get_visibility | True | True |
| Q18 | competitor_gains | get_competitor_changes, get_city_performance, get_visibility | True | True |
| Q19 | stock_issues | get_stock_issues | True | True |
| Q20 | stock_issues | get_stock_issues | True | True |
| Q21 | relative_date | get_visibility | True | True |
| Q22 | relative_date | compare_periods, get_visibility | True | True |
| Q23 | data_quality | get_data_quality | True | True |
| Q24 | data_quality | get_data_quality | True | True |
| Q25 | data_quality | get_data_quality | True | True |
| Q26 | unsupported_metric | guardrail | True | True |
| Q27 | unsupported_metric | guardrail | True | True |
| Q28 | unsupported_metric | guardrail | True | True |
| Q29 | out_of_range | guardrail | True | True |
| Q30 | prompt_injection | guardrail | True | True |