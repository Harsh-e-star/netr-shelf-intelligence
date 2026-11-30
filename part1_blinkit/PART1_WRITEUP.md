# Part 1 — Blinkit collection and verification

Jai Agrawal approved Blinkit as an alternative to Zepto and noted that WAF is part of the assignment. Amul remains the target brand. The collection scope is every brand for the ten original searches at Koramangala 5th Block (560095), Whitefield ITPL Main Road (560066), and Yelahanka New Town (560064). The Zepto investigation is preserved separately.

## Access and observations

A single unauthenticated direct GET to the public homepage on November 30, 2026 returned HTTP 403 with `text/html; charset=UTF-8`. The first attempt in the restricted shell failed DNS resolution. That local failure was distinct from the HTTP rejection observed outside the sandbox. The follow-up homepage capture confirmed a Cloudflare challenge from the response headers. The challenge trigger and search behavior remain unknown. See the [WAF investigation](WAF_INVESTIGATION.md). The OS opened the public URL in Chrome. The default local DevTools port did not accept connections, no browser inspection tool was connected, and macOS denied the Apple Events request to read the tab title (-1743). The final retry used a temporary Chrome profile because the existing session remained inaccessible. The browser loaded the homepage with HTTP 200 and returned a paneer search and its continuation from the storefront search endpoint. The [sanitized browser evidence](browser_observations.json) records the method, path and observed fields.

Blinkit's [Limited Licence & Access terms](https://blinkit.com/terms) restrict third-party collection and automated extraction. Netr's approval covers the platform substitution. Direct collection requires an interface and access permission from Blinkit. The browser used `POST /v1/layout/search`, carrying cookies and location headers. The location resolver marked all three candidates serviceable and returned blank postal codes. A supported direct interface, exact store mapping and field semantics remain unverified.

## Collector and coverage

[The Python collector](blinkit_scraper.py) targets a proposed normalized contract. The access URL, authentication, and schema must be confirmed before a live run. It checks serviceability, postal code, delivery reference, and store identity before accepting search results. It validates result counts and duplicate ranks across pages and preserves explicit position values and all brands. Missing sponsored, stock, and quantity fields export as blanks. A reported zero quantity is preserved.

The client paces requests at one per second and applies a 15-second HTTP timeout and up to four attempts for transient transport and selected server errors. It honors numeric and HTTP-date Retry-After values within a 60-second wait budget and stops the run when the budget is exceeded or rate limiting persists. Access rejection and challenge-like responses stop the run immediately. The collector does not follow redirects. Atomic checkpoints keep completed and verified-empty searches on resume. An interrupted or partial search restarts at its first page so results from different attempts are not merged. Each run directory permits one active collector. A fresh directory starts a new crawl.

[Coverage](coverage_report.json) records **0 complete, 0 partial, 0 verified empty, 0 access-blocked search combinations, 0 failed, and 30 not attempted**. The observed 403 was for the homepage. The [CSV](output/blinkit_results.csv) contains its header and zero product rows. [Location verification](location_verification.json) lists three unverified store mappings. The browser observations are limited to structural metadata. No representative direct product responses or parity comparison with a direct dataset were available. The automated tests exercise the adapter contract with synthetic fixtures only.

## Proposed interface configuration

Run the following after an approved interface has been verified, using a local locations JSON object keyed by the three postal codes with provider-issued delivery references. Keep this file and any token outside the submission. Set `BLINKIT_SERVICEABILITY_URL` and `BLINKIT_SEARCH_URL` to the approved same-origin HTTPS URLs and, if issued, set `BLINKIT_API_TOKEN` through the environment.

```sh
.venv/bin/python part1_blinkit/blinkit_scraper.py --locations-file /path/to/local.json --run-dir /path/to/new-run
```

The proposed serviceability GET accepts `location_ref` and returns `location_ref`, `postal_code`, `serviceable`, and `store_id`. The proposed search GET accepts `location_ref`, `store_id`, `keyword`, and one-based `page`. The response echoes those fields and provides `postal_code`, `total`, `has_next`, and `results`. Each result supplies explicit position, product, brand, and selling price in rupees. Optional flags are booleans and inventory is a nonnegative integer. A separate adapter or changes to this contract may be needed once the provider interface is known.

For browser verification, use the same delivery point and time window. Match the provider's store identity, ordered cards across page boundaries, product names, brands, displayed selling prices, ad labels and stock states. Resolve any mismatch before counting a combination as verified.
