import csv
import json

import httpx
import pytest

from part1_blinkit import blinkit_scraper as scraper


def page(number, results, *, total=2, has_next=False):
    return {
        "store_id": "fixture-store", "location_ref": "fixture-location",
        "postal_code": "560095", "keyword": "protein bar", "page": number,
        "total": total, "has_next": has_next, "results": results,
    }


def item(position):
    return {"position": position, "product": "Fixture product", "brand": "Fixture brand", "price": 12}


def test_checkpoint_resume_and_export(tmp_path):
    records, locations = scraper.initial_state()
    progress = []

    class Provider:
        def get(self, url, params):
            if url == "service":
                return {"store_id": "fixture-store", "serviceable": True,
                        "postal_code": "560095", "location_ref": "fixture-location"}
            progress.append(params["keyword"])
            if params["keyword"] != "protein bar":
                raise scraper.AccessRejected("fixture access rejection")
            if params["page"] == 1:
                return page(1, [item(2)], has_next=True)
            if len(progress) == 2:
                raise scraper.AccessRejected("fixture access rejection")
            return page(2, [item(8) | {"sponsored": False, "units_available": 0}])

    refs = {"560095": "fixture-location"}
    key = "560095/protein bar"
    scraper.collect(tmp_path, refs, ("service", "search"), Provider(), records, locations, "fixture")
    assert records[key]["status"] == "partial"
    assert records[key]["access_rejected"] is True
    state = json.loads((tmp_path / ".checkpoint.json").read_text())
    records, locations = state["records"], state["locations"]
    scraper.collect(tmp_path, refs, ("service", "search"), Provider(), records, locations, "fixture")
    scraper.export(tmp_path, records, locations)
    assert records[key]["status"] == "complete"
    assert records["560095/peanut butter"]["status"] == "blocked"
    assert records["560095/greek yogurt"]["status"] == "not_attempted"
    with (tmp_path / "output/blinkit_results.csv").open() as file:
        rows = list(csv.DictReader(file))
    assert [row["position"] for row in rows] == ["2", "8"]
    assert [row["sponsored"] for row in rows] == ["", "no"]
    assert [row["units_available"] for row in rows] == ["", "0"]
    assert "fixture-location" not in (tmp_path / "output/raw_responses/560095-protein-bar.json").read_text()


def test_duplicate_rank_and_unverifiable_empty():
    def parse(body, number=1, previous=()):
        return scraper.search_rows(body, "fixture-store", "560095", "fixture-location",
                                   "protein bar", number, previous, "fixture-time")

    assert parse(page(1, [], total=0)) == []
    with pytest.raises(scraper.CollectionError, match="pagination"):
        parse(page(1, []))
    earlier = parse(page(1, [item(4)], has_next=True))
    with pytest.raises(scraper.CollectionError, match="duplicate"):
        parse(page(2, [item(4)]), 2, earlier)


def test_retry_after_and_access_rejection(monkeypatch):
    sleeps = []
    monkeypatch.setattr(scraper.time, "sleep", sleeps.append)
    responses = iter([
        httpx.Response(429, headers={"Retry-After": "7"}),
        httpx.Response(403, headers={"x-amzn-waf-action": "challenge"}),
    ])
    with httpx.Client(transport=httpx.MockTransport(lambda _: next(responses))) as client:
        with pytest.raises(scraper.AccessRejected, match="403"):
            scraper.Transport(client).get("https://fixture.invalid", {})
    assert 7 in sleeps
    assert scraper.retry_delay("Wed, 01 Jan 2020 00:00:00 GMT", 0) == 0


@pytest.mark.parametrize(("status", "headers", "expected"), [
    (401, {}, "authentication"),
    (403, {}, "access_rejected"),
    (403, {"cf-mitigated": "challenge"}, "waf_challenge"),
    (422, {}, "invalid_request"),
    (429, {}, "rate_limit"),
    (503, {}, "transient_server"),
    (200, {"content-type": "text/html"}, "unexpected_content_type"),
])
def test_failure_categories(monkeypatch, status, headers, expected):
    monkeypatch.setattr(scraper.time, "sleep", lambda _: None)
    calls = []

    def respond(request):
        calls.append(request)
        return httpx.Response(status, headers=headers)

    with httpx.Client(transport=httpx.MockTransport(respond)) as client:
        with pytest.raises(scraper.CollectionError) as error:
            scraper.Transport(client).get("https://fixture.invalid", {})
    assert error.value.evidence()["failure_category"] == expected
    assert error.value.evidence()["http_status"] == status
    assert len(calls) == (4 if status in (429, 503) else 1)


def test_wrong_store_classified_as_location_error():
    with pytest.raises(scraper.CollectionError) as error:
        scraper.search_rows(page(1, [], total=0), "different-store", "560095", "fixture-location",
                            "protein bar", 1, [], "fixture-time")
    assert error.value.category == "location"
