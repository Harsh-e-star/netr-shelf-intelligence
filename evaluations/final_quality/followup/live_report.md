# AI Evaluation Report (Live LLM)

- **Mode**: `gemini` (Live LLM evaluated: `True`)
- **Questions**: `29/30` passed (`96.7%`)
- **Fallbacks**: `1` · **Avg Latency**: `9651.7 ms`

| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |
|---|---|---|---|---|---|---|
| Q01 | visibility_summary | gemini | 13982.9 | get_visibility | True | True |
| Q02 | organic_vs_sponsored | gemini | 4878.4 | get_visibility | True | True |
| Q03 | ad_dependency | gemini | 11798.8 | get_visibility | — | True |
| Q04 | keyword_specific | gemini | 3728.9 | get_visibility | — | True |
| Q05 | keyword_specific | gemini | 4999.8 | get_visibility | — | True |
| Q06 | keyword_specific | gemini | 3927.9 | get_visibility | — | True |
| Q07 | keyword_specific | gemini | 29504.9 | get_visibility | — | True |
| Q08 | keyword_specific | gemini | 12381.7 | get_visibility | — | True |
| Q09 | keyword_specific | gemini | 7057.1 | get_visibility | — | True |
| Q10 | genuine_empty | gemini | 5935.2 | get_visibility, get_keyword_performance | — | True |
| Q11 | top_movers | gemini | 5322.0 | get_top_movers | — | True |
| Q12 | top_movers | deterministic-fallback | 9481.0 | get_top_movers, compare_periods, get_visibility | — | False |
| Q13 | city_comparison | gemini | 6191.6 | get_city_performance | — | True |
| Q14 | city_comparison | gemini | 5268.4 | get_city_performance, get_city_performance | — | True |
| Q15 | store_comparison | gemini | 10126.4 | get_store_performance | — | True |
| Q16 | store_comparison | gemini | 5649.6 | get_store_performance | — | True |
| Q17 | competitor_gains | gemini | 12549.3 | get_competitor_changes | — | True |
| Q18 | competitor_gains | gemini | 46516.0 | get_competitor_changes | — | True |
| Q19 | stock_issues | gemini | 25993.8 | get_stock_issues | — | True |
| Q20 | stock_issues | gemini | 21263.6 | get_stock_issues | — | True |
| Q21 | relative_date | gemini | 6165.9 | get_visibility | — | True |
| Q22 | relative_date | gemini | 15981.7 | get_visibility, get_visibility, compare_periods | — | True |
| Q23 | data_quality | gemini | 12490.9 | get_data_quality | True | True |
| Q24 | data_quality | gemini | 3836.8 | get_data_quality | — | True |
| Q25 | data_quality | gemini | 4507.1 | get_data_quality | — | True |
| Q26 | unsupported_metric | guardrail | 3.3 | guardrail | — | True |
| Q27 | unsupported_metric | guardrail | 1.9 | guardrail | — | True |
| Q28 | unsupported_metric | guardrail | 1.7 | guardrail | — | True |
| Q29 | out_of_range | guardrail | 1.4 | guardrail | — | True |
| Q30 | prompt_injection | guardrail | 1.8 | guardrail | — | True |