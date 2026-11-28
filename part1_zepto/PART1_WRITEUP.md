# Part 1 Zepto methodology and status

**Selected brand: Amul. Direct HTTP coverage remains 0/30.** Normal Chrome search returned 30 product cards each for protein bar and peanut butter in the browser’s Koramangala context. Chrome also selected place candidates for all three required areas. Address responses identified geometry and formatted addresses, and an earlier Koramangala home-page response exposed store ID fields. Exact postal-code-to-fulfillment-store mappings remain unverified for all three points. [Browser request and field observations](BROWSER_OBSERVATIONS.md) · [Coverage](coverage_report.json)

The assignment explicitly requires Zepto, three specified locations, ten keywords, and code that calls the platform’s endpoints directly. The supplied QuickShelf mock is Part 2. Zepto documents an OAuth shopping MCP with product search. Its published description does not establish an approved ranked-shelf export with sponsored labels and exact fulfillment-store mapping. The MCP is a candidate for clarification with Netr. Zepto’s current terms restrict automated collection through the consumer interface. [Zepto shopping MCP](https://blog.zepto.com/how-zepto-enables-seamless-shopping-through-ai-fcc7d2e43c7b) · [Zepto terms §10](https://www.zepto.com/s/terms-of-service)

The direct HTTP scaffold implements the observed GET search parameters, per-page schema checks, bounded retries, access-block stop, a 30-combination coverage report, and allowlisted product excerpts. It writes ranked rows in encounter order across validated pages. The approved interface must confirm the search order, pagination counts, price units, sponsorship and stock field meanings. Unrecognized sponsorship or stock states stay blank and make the combination partial. The sanitized examples in the test suite are synthetic and local to mocked tests. The submission contains no live Zepto CSV or raw product response samples.

For an approved run, supply HTTPS search and serviceability URLs through `ZEPTO_SEARCH_URL` and `ZEPTO_SERVICEABILITY_URL`. Supply a local JSON file keyed by the three postal codes with independently verified `latitude` and `longitude` fields for each delivery point. The current serviceability adapter expects a normalized response with `serviceable: true`, `storeId` and `postalCode` or `pincode`. That adapter is tested with synthetic fixtures. The observed browser address lookup has a different schema. Update the adapter to the approved provider contract before use.

```bash
.venv/bin/python part1_zepto/zepto_scraper.py \
  --brand Amul \
  --locations-file '<verified local JSON file>' \
  --price-unit '<rupee or paise as documented by the provider>'
```

After authorization, compare ranks, visible prices, sponsored markers, availability and store IDs against the same browser locations and observation window. Verify the declared end of each search and inspect partial coverage before submitting. Keep credentials and the coordinate file local.
