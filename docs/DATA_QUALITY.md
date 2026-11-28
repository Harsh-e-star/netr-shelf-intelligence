# Data Quality Policy & Diagnostics

1. **Quality States**: `complete` (100% first-screen & full-search), `partial` (first-screen measured, some deeper pages failed or minor gaps), `inconsistent` (quarantined identity mismatches >5%), `unavailable` (<50% first-screen coverage).
2. **Soft Failures**: HTTP 200 responses missing `total` are rejected as invalid and retried.
3. **Identity Quarantining**: Responses where `returned store_id != requested store_id` are logged to `quality_issues`, stored in `raw_responses`, marked `quarantined`, and excluded from all analytics.
4. **Partial Pagination**: When Page 1 succeeds and Page 2/3 fails with `502`, Page 1 is preserved (`first_screen_complete = 1`, `full_search_complete = 0`) so first-screen analytics remain valid while full-search coverage discloses the gap.
