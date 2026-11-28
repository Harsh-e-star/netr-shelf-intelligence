# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `5/30` passed (`16.7%`)
- **Fallbacks**: `25` · **Avg Latency**: `3853.0 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | deterministic-fallback | 4746.7 | get_visibility | True | False |
| Q02 | organic_vs_sponsored | deterministic-fallback | 4498.9 | compare_periods, get_visibility | True | False |
| Q03 | ad_dependency | deterministic-fallback | 4654.2 | get_visibility | — | False |
| Q04 | keyword_specific | deterministic-fallback | 4772.5 | get_visibility, get_keyword_performance | — | False |
| Q05 | keyword_specific | deterministic-fallback | 4451.4 | get_visibility, get_keyword_performance | — | False |
| Q06 | keyword_specific | deterministic-fallback | 4425.7 | get_visibility, get_keyword_performance | — | False |
| Q07 | keyword_specific | deterministic-fallback | 5101.0 | get_visibility, get_keyword_performance | — | False |
| Q08 | keyword_specific | deterministic-fallback | 4958.1 | get_visibility, get_keyword_performance | — | False |
| Q09 | keyword_specific | deterministic-fallback | 4473.2 | get_visibility, get_keyword_performance | — | False |
| Q10 | genuine_empty | deterministic-fallback | 4775.0 | get_visibility, get_keyword_performance | — | False |
| Q11 | top_movers | deterministic-fallback | 4560.7 | get_top_movers, compare_periods, get_visibility | — | False |
| Q12 | top_movers | deterministic-fallback | 4546.4 | get_top_movers, compare_periods, get_visibility | — | False |
| Q13 | city_comparison | deterministic-fallback | 4465.6 | get_city_performance | — | False |
| Q14 | city_comparison | deterministic-fallback | 4627.9 | get_city_performance, compare_periods | — | False |
| Q15 | store_comparison | deterministic-fallback | 4845.1 | get_store_performance, get_visibility | — | False |
| Q16 | store_comparison | deterministic-fallback | 4799.3 | get_store_performance | — | False |
| Q17 | competitor_gains | deterministic-fallback | 4481.2 | get_competitor_changes, get_visibility | — | False |
| Q18 | competitor_gains | deterministic-fallback | 4450.3 | get_competitor_changes, get_city_performance, get_visibility | — | False |
| Q19 | stock_issues | deterministic-fallback | 4434.9 | get_stock_issues | — | False |
| Q20 | stock_issues | deterministic-fallback | 4459.3 | get_stock_issues | — | False |
| Q21 | relative_date | deterministic-fallback | 4507.6 | get_visibility | — | False |
| Q22 | relative_date | deterministic-fallback | 4997.7 | compare_periods, get_visibility | — | False |
| Q23 | data_quality | deterministic-fallback | 4552.9 | get_data_quality | True | False |
| Q24 | data_quality | deterministic-fallback | 4579.2 | get_data_quality | — | False |
| Q25 | data_quality | deterministic-fallback | 4421.0 | get_data_quality | — | False |
| Q26 | unsupported_metric | guardrail | 1.9 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 0.9 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 0.8 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 0.7 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 0.7 | guardrail | — | True |