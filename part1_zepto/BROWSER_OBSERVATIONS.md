# Zepto browser verification

On November 28, 2026, a connection to the authorized existing Chrome session verified normal searches for **protein bar** and **peanut butter** on `www.zepto.com`. Each displayed 30 product cards in the active Koramangala context. This is browser evidence in a broadly labeled locality. It does not establish the precise assignment delivery point or count toward direct HTTP coverage.

| Browser request | Method and parameters | Role observed |
| --- | --- | --- |
| `https://bff-gateway.zepto.com/search-federator-service/api/v1/search` | GET with `query`, `mode`, `pageNumber` | HTTP 200. `TYPED` returned suggestions without product items. `AUTOSUGGEST` with page 0 returned 30 product items per tested keyword. |
| `https://bff-gateway.zepto.com/api/v1/maps/place/autocomplete/` | GET with `place_name`, `user_latitude`, `user_longitude` | HTTP 200. Response includes `predictions[]` and `status`. A prediction includes a place identifier and formatted description. This verifies autocomplete only. |
| `https://bff-gateway.zepto.com/api/v1/maps/place/details/` | GET with `place_id` | HTTP 200 after choosing the 5th Block Koramangala autocomplete candidate. |
| `https://bff-gateway.zepto.com/api/v1/user/customer/address/location` | GET with `latitude`, `longitude` | HTTP 200 during the same address-resolution flow. The response-to-store mapping still needs validation. |
| `https://bff-gateway.zepto.com/user-search-service/api/v3/search/filters` | POST JSON with query, mode, session identifier field and page number | HTTP 200. Filter UI metadata, separate from ranked product results. |
| `https://www.zepto.com/search` | GET browser navigation fetch with `_rsc` | Page transition. Ranked products were observed in the separate search gateway response. |
| Event publishing, analytics and Faro collection | Browser telemetry requests | Excluded from product and address evidence. |

The response places products under `layout[].data.resolver.data.items[]`. Product entries have `position`, `index`, `info` and a nested `productResponse`. Observed fields include `storeId`, `product.name`, `product.brand`, `sellingPrice`, `discountedSellingPrice`, `outOfStock` and `availableQuantity`. The response also carries `currentPage`, `pageProductCount`, `totalProductCount` and `hasReachedEnd`. Price units, position base, sponsored attribution, stock-count semantics, store serviceability and cross-page behavior require verification. Address autocomplete was exercised for the three requested addresses. Selecting the 5th Block Koramangala candidate exposed the details and reverse-location requests. Confirmed delivery coverage for all three assignment points remains unverified.

This evidence retains field names, request metadata and counts. Product rows, session values, exact browser address details and browser credentials are excluded. The earlier HTTP 202 challenge was a separate observation from the working browser session. Zepto’s published terms §§10.1 and 10.4 restrict automated collection and use outside the provided interface. Direct collection remains conditional on a provider-approved route. [Zepto Terms of Use](https://www.zepto.com/s/terms-of-service)

## Three-location follow-up

All three named place candidates were selected using the existing Chrome location picker. The place-details response exposed address components, formatted address and geometry. The coordinate lookup exposed label, formatted address, short address and metadata. The observed address responses and current address heading did not corroborate the requested postal code. Whitefield's displayed heading also did not match the requested area label under the applied check.

An earlier Koramangala home-page load returned HTTP 200 from `/lms/api/v2/get_page` and exposed `storeServiceableResponse.storeId`, `storeServiceableResponseV2[].storeId`, and IDs nested in ETA metadata. These show that store IDs can be exposed through normal responses. The evidence does not establish which ID fulfills the exact delivery point. No matching home-page store mapping was verified for Whitefield or Yelahanka.

[Sanitized three-location observation metadata](location_verification.json)
