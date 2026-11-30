# Blinkit access investigation

November 30, 2026 · Bengaluru scope · Amul

## Observed attempts

| Approach | Observed response | Outcome and interpretation |
|---|---|---|
| Ordinary direct GET to `https://blinkit.com/`, first session | Shell DNS resolution failed under the restricted execution profile. The same public URL returned HTTP 403 and HTML when execution was permitted. | The local DNS failure and remote HTTP rejection were different events. The original capture did not include a challenge marker. |
| Ordinary direct GET to the same public homepage, follow-up session | HTTP/2 403, `content-type: text/html; charset=UTF-8`, `server: cloudflare`, `cf-mitigated: challenge`. No `Retry-After` or `WWW-Authenticate` appeared in the allowlisted response headers. | An explicit Cloudflare challenge is confirmed for this unauthenticated homepage request. The capture does not reveal the rule that triggered it or how a location or search request would behave. |
| Existing Chrome via Chrome DevTools MCP using `--browserUrl` | Chrome listened on loopback port 9222. The HTTP `/json/list` route returned 404, and MCP could not connect in this mode. | A listening socket alone did not provide a usable DevTools discovery endpoint. This 404 came from loopback, not Blinkit. |
| Existing Chrome via Chrome DevTools MCP using `--autoConnect` | MCP reported that macOS blocked its read of Chrome's `DevToolsActivePort` file. The earlier Chrome tab-title check through Apple Events was also denied by macOS. | No browser request, session state, or search response was available for inspection. Browser and direct HTTP behavior can be compared only after the existing Chrome session is accessible. |
| Official Blinkit terms, privacy information, Seller Hub and partnership pages | Blinkit publishes registration requirements for ordering, describes collection of location data, and offers Seller Hub for onboarding, listings and inventory management. The reviewed sources did not document a direct consumer search API, its authentication, or a store-scoped search contract. | Normal customer sessions and seller access are distinct from a Blinkit-approved read-only search integration. Netr approved the assignment platform change. Blinkit's terms govern provider access. [Terms](https://blinkit.com/terms) · [Privacy](https://blinkit.com/privacy-policy) · [Seller Hub](https://seller.blinkit.com/) · [Partnerships](https://blinkit.com/pages/partner) |

The homepage probe recorded status and selected response headers only. No body, cookies, challenge tokens, authorization values or customer data were retained.

## Failure classes in the collector

| Classification | Evidence | Collector action |
|---|---|---|
| Authentication | HTTP 401 or 407, absent an explicit challenge marker | Stops and records status. Auth material must come through the approved interface. |
| Invalid request | HTTP 400, 405, 415 or 422 without a more specific signal | Records the rejection without retrying that request. Exact field-level causes require the provider contract. |
| Location | Unserviceable delivery point, unmatched location reference or postal code, missing store, or store mismatch in a response | Rejects the measurement. A changed store requires a fresh run directory for that scope. |
| Rate limit | HTTP 429 | Honors seconds or HTTP-date `Retry-After` and applies exponential backoff. Stops on exhausted attempts or cooldown beyond the 60-second wait budget. |
| WAF challenge | Explicit Cloudflare challenge or AWS challenge/CAPTCHA header | Stops immediately and records the status and category. The AWS cases are classifier support, not observed Blinkit behavior. |
| Access rejected | Plain 403, restricted response, or redirect without an explicit challenge marker | Stops without following redirects and leaves the cause unresolved. |
| Transient server or transport | Selected 5xx or a transport failure | Retries up to four total attempts with exponential backoff and at least one second between request starts. |
| Response validation | Invalid JSON or malformed pagination, ranks or product fields; unexpected content type is tracked separately | Excludes invalid pages from the dataset. Unexpected content type stops the run. |

Among the listed failure categories, only the Cloudflare homepage challenge was observed against Blinkit. The other classifications were tested locally against the proposed adapter contract. Authentication for product search, guest-session behavior, rate limits, pricing and inventory semantics, and location-to-store mapping remain unverified.

## Collection and verification gates

1. Use the existing Chrome session for normal storefront interaction. Record the method, host and path, parameter names, status, and response field names for a normal search and its next page. Preserve metadata only and keep account and session material inside Chrome.
2. Repeat the same search after changing the delivery point through the normal UI. Verify the postal code and compare any visible serviceability or store evidence with search response metadata. A label or ETA alone does not prove a store mapping.
3. If Blinkit supplies an approved direct interface, compare a permitted request with the browser observation at the same verified delivery point and time. Validate page boundaries, ranks, names, prices, sponsored flags, and stock. Confirm the direct contract before using the adapter.
4. Run the 30 original combinations through the approved route. Save field-allowlisted excerpts of validated results and distinguish unavailable fields, explicit empty results, partial searches and unattempted searches.

Direct search coverage is **0/30**, all unattempted. The final retry below records the storefront request and the evidence available for its response and location mapping. [Coverage](coverage_report.json) · [Methodology](PART1_WRITEUP.md)

## Final time-boxed retry

The existing Chrome session still failed to attach. MCP automatic discovery reported that macOS denied access to `DevToolsActivePort`, and the loopback discovery endpoint returned HTTP 404. A separate temporary Chrome profile worked through the same MCP server. It loaded the public Blinkit homepage with HTTP 200 and presented the normal delivery-location picker. This provides a browser-versus-direct homepage comparison against the earlier HTTP 403 Cloudflare challenge. The toolkit documented the two Chrome connection modes. [Chrome DevTools MCP configuration](https://developer.chrome.com/docs/devtools/agents/get-started/configuration)

Through the normal UI, the fresh profile selected 5th Block Koramangala and searched for **paneer** without customer login. The browser made a guest bootstrap request, and the search requests carried a cookie and latitude and longitude headers. Their presence establishes the observed browser context. Which values the server requires and whether Blinkit offers supported direct authentication remain unknown.

| Browser action | Network observation | Interpretation |
|---|---|---|
| Search for paneer | `POST /v1/layout/search` with `q` and `search_type`; JSON body `{}`; HTTP 200 | This is the observed storefront endpoint. `/s/?q=paneer` is the UI route. |
| Continuation during the same search | HTTP 200 from the same POST route with `offset=12`, `limit=12`, `page_index=1`, and additional widget, query, session-context and pagination fields. Request content length was zero. | The browser uses continuation state. The observed request does not establish a full pagination contract. |
| Select Koramangala, Whitefield ITPL Main Road and Yelahanka New Town | Each `GET /location/info` returned HTTP 200 and `is_serviceable: true`. Each captured `postal_code` was an empty string. | The storefront accepted all three named candidates. Exact postal-to-fulfillment-store mapping remains unverified. |

The search responses included `is_success`, `response.snippets`, and snippet data with product-card fields such as `mrp`, `normal_price`, `inventory`, and `is_sold_out`. A nested cart item exposed fields for product ID and name, brand, price, quantity, and merchant ID. Merchant identity is not established as store identity, and cart quantity and inventory fields are not validated measures of physical units. The UI rendered Amul paneer cards with rupee prices. Sponsored status and pagination completeness remain unverified.

Only allowlisted structural observations were retained. No separate product dataset, session values, coordinates, or raw payload was saved. No direct search POST was sent, as a supported direct route was not established. All 30 direct collection combinations remain unattempted. [Browser evidence](browser_observations.json) · [Location verification](location_verification.json)
