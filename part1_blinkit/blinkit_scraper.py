"""Direct HTTP collector for a Blinkit-approved normalized interface.

The request and response contract below is a proposed adapter contract.
The observed storefront route in WAF_INVESTIGATION.md has no verified direct access contract.
"""

import argparse
import csv
import fcntl
import hashlib
import itertools
import json
import math
import os
import tempfile
import time
from collections import Counter
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlsplit

import httpx

LOCALITIES = {
    "560095": "Koramangala 5th Block, Bengaluru",
    "560066": "Whitefield ITPL Main Road, Bengaluru",
    "560064": "Yelahanka New Town, Bengaluru",
}
KEYWORDS = (
    "protein bar", "peanut butter", "greek yogurt", "cold coffee", "energy drink",
    "dark chocolate", "muesli", "ice cream", "chips", "paneer",
)
COLUMNS = (
    "locality", "keyword", "position", "product", "brand", "sponsored", "price",
    "in_stock", "units_available", "store_id", "crawled_at",
)
PRODUCT_FIELDS = COLUMNS[2:9]
MAX_PAGES = 50


class CollectionError(RuntimeError):
    def __init__(self, message, *, category="response_validation", http_status=None):
        super().__init__(message)
        self.category = category
        self.http_status = http_status

    def evidence(self):
        return {"reason": str(self), "failure_category": self.category, "http_status": self.http_status,
                "access_rejected": isinstance(self, AccessRejected)}


class StopRun(CollectionError):
    pass


class AccessRejected(StopRun):
    pass


def retry_delay(value, attempt):
    if value is None:
        return 2 ** attempt
    try:
        delay = int(value)
    except ValueError:
        try:
            delay = (parsedate_to_datetime(value) - datetime.now(timezone.utc)).total_seconds()
        except (TypeError, ValueError, OverflowError):
            return 2 ** attempt
    return max(0, delay)


class Transport:
    def __init__(self, client):
        self.client = client
        self.next_request = 0.0

    def get(self, url, params):
        for attempt in range(4):
            time.sleep(max(0, self.next_request - time.monotonic()))
            self.next_request = time.monotonic() + 1
            try:
                response = self.client.get(url, params=params, follow_redirects=False, timeout=15)
            except httpx.TransportError:
                if attempt == 3:
                    raise CollectionError("transport retry budget exhausted", category="transport_error") from None
                time.sleep(retry_delay(None, attempt))
                continue
            status = response.status_code
            if (response.headers.get("x-amzn-waf-action", "").lower() in {"challenge", "captcha"}
                    or response.headers.get("cf-mitigated", "").lower() == "challenge"):
                raise AccessRejected(f"explicit challenge marker (HTTP {status})",
                                     category="waf_challenge", http_status=status)
            if status in (401, 407):
                raise AccessRejected(f"authentication required (HTTP {status})",
                                     category="authentication", http_status=status)
            if status in (202, 403, 451) or response.is_redirect:
                raise AccessRejected(f"access rejected or redirected (HTTP {status})",
                                     category="access_rejected", http_status=status)
            if status in (429, 500, 502, 503, 504):
                category = "rate_limit" if status == 429 else "transient_server"
                delay = max(2 ** attempt, retry_delay(response.headers.get("Retry-After"), attempt))
                if delay > 60 or (status == 429 and attempt == 3):
                    raise StopRun(f"server cooldown or rate-limit budget exhausted (HTTP {status})",
                                  category=category, http_status=status)
                if attempt < 3:
                    time.sleep(delay)
                    continue
                raise CollectionError(f"server retry budget exhausted (HTTP {status})",
                                      category=category, http_status=status)
            if status in (400, 405, 415, 422):
                raise CollectionError(f"request rejected (HTTP {status})",
                                      category="invalid_request", http_status=status)
            if status != 200:
                raise CollectionError(f"unexpected HTTP {status}",
                                      category="unexpected_http", http_status=status)
            if response.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
                raise AccessRejected("unexpected non-JSON response from the approved interface",
                                     category="unexpected_content_type", http_status=status)
            try:
                body = response.json()
            except ValueError:
                raise CollectionError("invalid JSON") from None
            if not isinstance(body, dict):
                raise CollectionError("expected a JSON object")
            return body
        raise AssertionError("retry loop exhausted")


def verified_store(body, postal, location_ref):
    store = body.get("store_id")
    if (body.get("postal_code") != postal or body.get("location_ref") != location_ref
            or body.get("serviceable") is not True or not isinstance(store, str) or not store.strip()):
        raise CollectionError("delivery point or fulfillment store could not be verified", category="location")
    return store


def search_rows(body, store, postal, location_ref, keyword, page, previous, timestamp):
    total, items = body.get("total"), body.get("results")
    if (body.get("store_id"), body.get("location_ref"), body.get("postal_code")) != (store, location_ref, postal):
        raise CollectionError("search did not match the verified delivery point or store", category="location")
    if (body.get("keyword") != keyword or type(body.get("page")) is not int or body["page"] != page
            or type(total) is not int or total < 0 or not isinstance(items, list)
            or type(body.get("has_next")) is not bool):
        raise CollectionError("inconsistent search metadata")
    count = len(previous) + len(items)
    if count > total or body["has_next"] != (count < total) or (not items and (page != 1 or total != 0)):
        raise CollectionError("inconsistent pagination or unverifiable empty response")

    rows = []
    positions = {row["position"] for row in previous}
    last = previous[-1]["position"] if previous else 0
    for item in items:
        if not isinstance(item, dict):
            raise CollectionError("invalid product")
        rank = item.get("position")
        name, brand, price = (item.get("product"), item.get("brand"), item.get("price"))
        if (type(rank) is not int or rank in positions or rank <= last
                or not all(isinstance(value, str) and value.strip() for value in (name, brand))
                or type(price) not in (int, float) or price < 0
                or (type(price) is float and not math.isfinite(price))):
            raise CollectionError("invalid product or duplicate rank")
        if "store_id" in item and item["store_id"] != store:
            raise CollectionError("product store differs from the verified store", category="location")
        row = {key: item.get(key) for key in PRODUCT_FIELDS}
        for key in ("sponsored", "in_stock"):
            value = row[key]
            if value is not None and type(value) is not bool:
                raise CollectionError("invalid sponsored or stock flag")
            row[key] = "" if value is None else ("yes" if value else "no")
        units = row["units_available"]
        if units is not None and (type(units) is not int or units < 0):
            raise CollectionError("invalid available quantity")
        row.update(locality=LOCALITIES[postal], keyword=keyword, store_id=store, crawled_at=timestamp)
        rows.append(row)
        positions.add(rank)
        last = rank
    return rows


def write_atomic(path, write):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="", dir=path.parent,
                                     delete=False) as file:
        temporary = Path(file.name)
        try:
            write(file)
            file.flush()
            os.fsync(file.fileno())
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)


def write_json(path, value):
    write_atomic(path, lambda file: file.write(json.dumps(value, indent=2) + "\n"))


def export(root, records, locations):
    combinations = list(records.values())
    raw_dir = root / "output/raw_responses"
    raw_dir.mkdir(parents=True, exist_ok=True)
    for record in combinations:
        keyword = record["keyword"].replace(" ", "-")
        path = raw_dir / f"{record['postal_code']}-{keyword}.json"
        if record.get("samples"):
            write_json(path, {"pages": record["samples"]})
        else:
            path.unlink(missing_ok=True)
    columns = Counter(record["status"] for record in combinations)
    rows = [row for record in combinations for row in record["rows"]]

    def write_csv(file):
        writer = csv.DictWriter(file, COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)

    write_atomic(root / "output/blinkit_results.csv", write_csv)
    write_json(root / "coverage_report.json", {
        "platform": "Blinkit", "target_brand": "Amul", "planned": 30, "rows": len(rows),
        "counts": {key: columns[key] for key in (
            "complete", "partial", "empty", "blocked", "failed", "not_attempted",
        )},
        "combinations": [{k: v for k, v in record.items() if k not in ("rows", "samples")} | {"rows": len(record["rows"])}
                         for record in combinations],
    })
    write_json(root / "location_verification.json", locations)


def setup(locations_file):
    try:
        refs = json.loads(locations_file.read_text())
        urls = tuple(os.environ[name] for name in ("BLINKIT_SERVICEABILITY_URL", "BLINKIT_SEARCH_URL"))
        parsed = [urlsplit(url) for url in urls]
        if (not isinstance(refs, dict) or refs.keys() != LOCALITIES.keys()
                or not all(isinstance(ref, str) and ref.strip() for ref in refs.values())
                or any(u.scheme != "https" or not u.hostname or u.username is not None or u.query or u.fragment
                       for u in parsed)
                or len({(u.hostname, u.port or 443) for u in parsed}) != 1):
            raise ValueError
    except (KeyError, OSError, ValueError):
        raise CollectionError("supply approved same-origin HTTPS URLs and three verified location references") from None
    return refs, urls


def collect(root, refs, urls, transport, records, locations, scope):
    checkpoint = root / ".checkpoint.json"
    for postal, locality in LOCALITIES.items():
        pending = [keyword for keyword in KEYWORDS
                   if records[f"{postal}/{keyword}"]["status"] not in ("complete", "empty")]
        if not pending:
            continue
        ref = refs[postal]
        try:
            store = verified_store(transport.get(urls[0], {"location_ref": ref}), postal, ref)
            if locations[postal].get("store_id") not in (None, store):
                raise CollectionError("store changed since checkpoint; start a fresh run directory", category="location")
            locations[postal].update(status="verified", store_id=store)
            for key in ("reason", "failure_category", "http_status", "access_rejected"):
                locations[postal].pop(key, None)
        except CollectionError as error:
            blocked = isinstance(error, AccessRejected)
            status = "blocked" if blocked else "failed"
            locations[postal].update(status=status, **error.evidence())
            for keyword in pending:
                record = records[f"{postal}/{keyword}"]
                record.update(status="partial" if record["rows"] else status, **error.evidence())
            write_json(checkpoint, {"scope": scope, "records": records, "locations": locations})
            if isinstance(error, StopRun):
                break
            continue
        for keyword in pending:
            record = records[f"{postal}/{keyword}"]
            rows, samples = [], []
            total = None
            timestamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
            stop = False
            try:
                for page in range(1, MAX_PAGES + 1):
                    body = transport.get(urls[1], {"location_ref": ref, "store_id": store,
                                                   "keyword": keyword, "page": page})
                    page_rows = search_rows(body, store, postal, ref, keyword, page, rows, timestamp)
                    if total is not None and body["total"] != total:
                        raise CollectionError("total changed across pages")
                    total = body["total"]
                    rows.extend(page_rows)
                    samples.append({
                        "page": page, "total": total, "has_next": body["has_next"],
                        "store_id": store, "keyword": keyword,
                        "results": [{key: item[key] for key in PRODUCT_FIELDS if key in item}
                                    for item in body["results"][:5]],
                        "sample_truncated": len(page_rows) > 5,
                    })
                    if not body["has_next"]:
                        break
                else:
                    raise CollectionError("page budget exhausted")
                record.update(status="complete" if rows else "empty", reason=None, failure_category=None, http_status=None, access_rejected=False)
            except CollectionError as error:
                blocked = isinstance(error, AccessRejected)
                stop = isinstance(error, StopRun)
                if rows:
                    record.update(status="partial", **error.evidence())
                elif record["rows"] and record["rows"][0]["store_id"] == store:
                    record.update(status="partial", **error.evidence())
                    rows, samples = record["rows"], record.get("samples", [])
                else:
                    record.update(status="blocked" if blocked else "failed", **error.evidence())
            record.update(rows=rows, samples=samples)
            write_json(checkpoint, {"scope": scope, "records": records, "locations": locations})
            if stop:
                return


def initial_state():
    records = {
        f"{postal}/{keyword}": {
            "postal_code": postal, "locality": LOCALITIES[postal], "keyword": keyword,
            "status": "not_attempted", "rows": [],
        } for postal, keyword in itertools.product(LOCALITIES, KEYWORDS)
    }
    locations = {postal: {"locality": locality, "status": "unverified", "store_id": None}
                 for postal, locality in LOCALITIES.items()}
    return records, locations


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--locations-file", type=Path)
    parser.add_argument("--run-dir", type=Path, required=True)
    parser.add_argument("--report-only", action="store_true")
    args = parser.parse_args()
    args.run_dir.mkdir(parents=True, exist_ok=True)
    with (args.run_dir / ".run.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            parser.error("a collector already has this run directory open")
        return run(args, parser)


def run(args, parser):
    checkpoint = args.run_dir / ".checkpoint.json"
    records, locations = initial_state()
    state = {}
    if checkpoint.exists():
        state = json.loads(checkpoint.read_text())
        records, locations = state["records"], state["locations"]
    if not args.report_only:
        if args.locations_file is None:
            parser.error("--locations-file is required for collection")
        try:
            refs, urls = setup(args.locations_file)
        except CollectionError as error:
            parser.error(str(error))
        scope = hashlib.sha256(json.dumps([refs, urls], sort_keys=True).encode()).hexdigest()
        if state and state["scope"] != scope:
            parser.error("endpoint or location configuration changed; use a fresh run directory")
        token = os.environ.get("BLINKIT_API_TOKEN")
        headers = {"Accept": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        with httpx.Client(headers=headers, trust_env=False) as client:
            collect(args.run_dir, refs, urls, Transport(client), records, locations, scope)
    export(args.run_dir, records, locations)
    return int(not args.report_only and any(
        entry["status"] not in ("complete", "empty") for entry in records.values()
    ))


if __name__ == "__main__":
    raise SystemExit(main())
