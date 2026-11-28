# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `25/30` passed (`83.3%`)
- **Fallbacks**: `5` · **Avg Latency**: `17204.9 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 39477.6 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 12305.9 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 3785.4 | get_visibility | — | True |
| Q04 | keyword_specific | gemini | 3424.8 | get_visibility | — | True |
| Q05 | keyword_specific | gemini | 6172.5 | get_visibility | — | True |
| Q06 | keyword_specific | deterministic-fallback | 4492.9 | get_visibility, get_keyword_performance | — | False |
| Q07 | keyword_specific | gemini | 11632.0 | get_visibility | — | True |
| Q08 | keyword_specific | gemini | 7269.6 | get_visibility | — | True |
| Q09 | keyword_specific | gemini | 11147.7 | get_visibility | — | True |
| Q10 | genuine_empty | gemini | 62234.6 | get_visibility, get_keyword_performance | — | True |
| Q11 | top_movers | gemini | 44167.6 | get_top_movers | — | True |
| Q12 | top_movers | deterministic-fallback | 30647.9 | get_top_movers, compare_periods, get_visibility | — | False |
| Q13 | city_comparison | gemini | 5144.7 | get_city_performance | — | True |
| Q14 | city_comparison | gemini | 12909.7 | get_city_performance, get_city_performance | — | True |
| Q15 | store_comparison | gemini | 7371.5 | get_store_performance | — | True |
| Q16 | store_comparison | deterministic-fallback | 4441.6 | get_store_performance | — | False |
| Q17 | competitor_gains | gemini | 11954.9 | get_competitor_changes | — | True |
| Q18 | competitor_gains | gemini | 4037.5 | get_competitor_changes | — | True |
| Q19 | stock_issues | gemini | 4652.9 | get_stock_issues | — | True |
| Q20 | stock_issues | deterministic-fallback | 64886.6 | get_stock_issues | — | False |
| Q21 | relative_date | gemini | 63107.0 | get_visibility | — | True |
| Q22 | relative_date | deterministic-fallback | 86125.9 | compare_periods, get_visibility | — | False |
| Q23 | data_quality | gemini | 5740.5 | get_data_quality | True | True |
| Q24 | data_quality | gemini | 3594.8 | get_data_quality | — | True |
| Q25 | data_quality | gemini | 5413.7 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 3.8 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 0.9 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 1.5 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 1.1 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 1.1 | guardrail | — | True |