# AI Disagreements & Corrections Log

This log records genuine engineering issues and corrections made during development:

1. **Validator Type-Check Bug (`response_validator.py`)**:
   - *Issue*: An initial draft of `validate_search_response` wrote `isinstance(mrp, int)` instead of `not isinstance(mrp, int)`, causing valid integer MRP responses to fail validation.
   - *Catch & Fix*: Caught immediately by `test_crawler_resume_and_quarantine` and fixed before running the production crawl and kill-restart demo.
2. **Per-Page vs. Per-Task Checkpointing**:
   - *Issue*: Treating a `(store, keyword, day)` task as binary `complete`/`failed` discards valid Page 1 (first-screen) data when Page 2 returns `502`.
   - *Correction*: Added `crawl_pages` alongside `crawl_tasks` with separate `first_screen_complete` and `full_search_complete` flags.
3. **Quarantining vs. Remapping `store_id` Mismatches**:
   - *Issue*: Silently accepting or auto-remapping a mismatched `store_id` risks attributing another store's inventory and rank to the requested store.
   - *Correction*: Quarantined mismatched responses in `raw_responses` and `quality_issues` and excluded them from denominators.
4. **Grounded Tool-Calling vs. Raw Prompting**:
   - *Issue*: Passing raw CSV/SQLite dumps to an LLM risks arithmetic hallucinations.
   - *Correction*: Enforced 12 typed deterministic tools shared with the dashboard API.
