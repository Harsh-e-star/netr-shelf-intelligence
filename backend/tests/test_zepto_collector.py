"""Synthetic fixtures only. All requests are intercepted locally."""

import json
import sys

import httpx
import pytest

from part1_zepto import zepto_scraper as zepto


def page(*items, number=0, end=True, total=None):
    return {
        "layout": [{"data": {"resolver": {"data": {"items": list(items)}}}}],
        "currentPage": number, "hasReachedEnd": end, "pageProductCount": len(items),
        "totalProductCount": len(items) if total is None else total,
        "userSessionId": "synthetic-session",
    }


def product(store="fixture-store", *, sponsored=True):
    return {"productResponse": {
        "storeId": store,
        "product": {"name": "Synthetic oats", "brand": "Fixture Brand"},
        "sellingPrice": 499, "outOfStock": False, "availableQuantity": 0,
        "isSponsored": sponsored,
    }}


def test_synthetic_parser_price_order_columns_and_unknowns():
    raw = page(product(), product(sponsored=None))
    raw["layout"][0]["data"]["resolver"]["data"]["items"].insert(0, {"name": "suggestion"})
    rows = zepto.parse_search_rows("Fixture", "oats", "fixture-store", raw, "fixture", offset=30, price_divisor=100)
    assert list(rows[0]) == zepto.CSV_COLUMNS
    assert [row["position"] for row in rows] == [31, 32]
    assert rows[0]["price"] == 4.99
    assert rows[0]["units available"] == 0
    assert [row["sponsored"] for row in rows] == ["yes", ""]
    assert rows[0]["in stock"] == "yes"


@pytest.mark.parametrize(("raw", "error"), [
    ({}, "page metadata"),
    (page(product("other")), "does not match"),
    (page({"productResponse": None}), "Malformed"),
    (page(end=False, total=100), "genuine empty"),
    (page(product() | {"productResponse": product()["productResponse"] | {"sellingPrice": True}}), "price"),
])
def test_rejects_malformed_or_unverified_pages(raw, error):
    with pytest.raises(zepto.CollectionError, match=error):
        zepto.parse_search_rows("Fixture", "oats", "fixture-store", raw, "fixture")


def test_valid_empty_page_and_allowlisted_fixture_sample():
    assert zepto.parse_search_rows("Fixture", "oats", "fixture-store", page(), "fixture") == []
    raw = page(product())
    sample = json.dumps(zepto._sample(raw, [product()]))
    assert "synthetic-session" not in sample
    assert "Fixture Brand" in sample


def test_synthetic_serviceability_and_multipage_get(monkeypatch):
    monkeypatch.setenv("ZEPTO_SERVICEABILITY_URL", "https://example.test/location")
    monkeypatch.setenv("ZEPTO_SEARCH_URL", "https://example.test/search")
    monkeypatch.setattr(zepto.time, "sleep", lambda _: None)
    seen = []

    def respond(request):
        assert request.method == "GET"
        assert "cookie" not in request.headers and "authorization" not in request.headers
        if request.url.path == "/location":
            return httpx.Response(200, json={"storeId": "fixture-store", "postalCode": 560095, "serviceable": True})
        assert request.url.params["mode"] == "AUTOSUGGEST"
        assert request.url.params["query"] == "oats"
        number = int(request.url.params["pageNumber"])
        seen.append(number)
        return httpx.Response(200, json=page(product(), number=number, end=number == 1, total=2))

    with httpx.Client(transport=httpx.MockTransport(respond)) as client:
        with pytest.raises(zepto.CollectionError, match="postal code"):
            zepto.resolve_store_id(client, 1, 2, "560066")
        store = zepto.resolve_store_id(client, 1, 2, "560095")
        rows, _ = zepto._collect_combination(client, "Fixture", "oats", store, divisor=100)
    assert seen == [0, 1]
    assert [row["position"] for row in rows] == [1, 2]


def test_access_failure_stops_run_and_writes_coverage(tmp_path, monkeypatch):
    monkeypatch.setenv("ZEPTO_SERVICEABILITY_URL", "https://example.test/location")
    monkeypatch.setenv("ZEPTO_SEARCH_URL", "https://example.test/search")
    calls = []

    def respond(request):
        calls.append(request)
        return httpx.Response(202, headers={"x-amzn-waf-action": "challenge"})

    client = httpx.Client(transport=httpx.MockTransport(respond))
    monkeypatch.setattr(zepto.httpx, "Client", lambda: client)
    path = tmp_path / "results.csv"
    locations = tmp_path / "synthetic_locations.json"
    locations.write_text(json.dumps({loc["postal_code"]: {"latitude": 1, "longitude": 2} for loc in zepto.LOCALITIES}))
    monkeypatch.setattr(sys, "argv", [
        "zepto", "--price-unit", "paise", "--locations-file", str(locations), "--out", str(path),
    ])
    with pytest.raises(SystemExit) as exit_info:
        zepto.main()
    assert exit_info.value.code == 1
    assert len(calls) == 1
    assert not path.exists()
    report = json.loads((tmp_path / "coverage_report.json").read_text())
    assert report["required_combinations"] == 30
    assert report["verified_combinations"] == 0
    assert {item["status"] for item in report["items"]} == {"blocked"}


def test_retry_budget_and_non_json_responses(monkeypatch):
    sleeps = []
    monkeypatch.setattr(zepto.time, "sleep", sleeps.append)
    responses = iter([httpx.Response(429, headers={"Retry-After": "2"}), httpx.Response(200, text="<html>")])
    with httpx.Client(transport=httpx.MockTransport(lambda _: next(responses))) as client:
        with pytest.raises(zepto.CollectionError, match="Expected a JSON"):
            zepto._request_json(client, "https://example.test", {}, {})
    assert sleeps == [2]
