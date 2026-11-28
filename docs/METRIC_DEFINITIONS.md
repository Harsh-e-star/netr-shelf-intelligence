# Metric Definitions

## 1. First-Screen Rank-Weighted Visibility
- **Scope**: Positions `1–8` (first screen).
- **Position weight**: `weight(rank) = 1 / log2(rank + 1)`.
- **Denominator**: Fixed 8-position opportunity sum `sum(1 / log2(r + 1) for r in 1..8) ≈ 4.18725`.
- **Formula**: `visibility = sum(weights of Peakfuel positions 1..8) / 4.18725 * 100`.
- **Empty & unmeasured**: Valid empty searches (`total = 0`) contribute `0`. Unmeasured/quarantined searches contribute `null` and are excluded from the observed denominator.
- **Disclaimer**: This is a visibility proxy, not actual impression share, sales share, or market share.

## 2. Organic vs. Sponsored & Ad Dependency
- `organic_visibility` and `sponsored_visibility` use the exact same denominator (`4.18725`) and the API's `sponsored` boolean.
- `total_visibility = organic_visibility + sponsored_visibility`.
- `ad_dependency = sponsored_visibility / total_visibility * 100` (returns `null` when `total_visibility == 0`).

## 3. Search-Volume Weighting & Matched Comparisons
- Keywords are weighted by `keywords.monthly_searches`. Stores receive equal weight within a keyword; days receive equal weight within a range.
- Period comparisons match on `(store_id, keyword_id)` pairs eligible in both periods to prevent coverage shifts from distorting deltas (reported in percentage points, `pp`).

## 4. Search-Observed Stock
- Deduplicated by `(product_id, store_id, day)`.
- If multiple keywords report conflicting `in_stock` values on the same `(product_id, store_id, day)`, the observation is flagged and excluded under `exclude_conflicting_product_store_day`.
- Absence from search results is never inferred as out of stock.

## Latest measured day and competitor evidence

The briefing selects the most recent validated day inside the active filters. The headline uses all eligible observations that day. Its previous-day change uses only the store-keyword pairs eligible on both the latest day and the preceding calendar day. When the matching cohort is smaller, the matched latest-day value can differ from the headline. Both values are shown. An unmeasured day or empty overlap leaves the comparison unavailable.

Competitor examples use the same store, keyword, rank and placement type across those two days. They require a net decline for Peakfuel and a net gain for the competitor within that store-keyword pair. The views report the associated organic and sponsored changes in percentage points. They describe an observed ranking change and leave causation open.
