"""Part 1 direct HTTP scaffold for a provider-approved interface.

The browser trace confirms the search method and query parameters. Store
resolution, price units, and sponsored attribution still need validation
against the approved interface before a submission crawl.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import os
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from typing import Any

import httpx

LOCALITIES = [
    {"locality": "Koramangala 5th Block, 560095", "postal_code": "560095"},
    {"locality": "Whitefield (ITPL Main Road), 560066", "postal_code": "560066"},
    {"locality": "Yelahanka New Town, 560064", "postal_code": "560064"},
]

KEYWORDS = [
    "protein bar",
    "peanut butter",
    "greek yogurt",
    "cold coffee",
    "energy drink",
    "dark chocolate",
    "muesli",
    "ice cream",
    "chips",
    "paneer",
]

CSV_COLUMNS = [
    "locality",
    "keyword",
    "position",
    "product",
    "brand",
    "sponsored",
    "price",
    "in stock",
    "units available",
    "store_id",
    "crawled_at",
]


def _load_dotenv_if_present() -> None:
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def _headers(store_id: str | None = None) -> dict[str, str]:
    headers = {"Accept": "application/json"}
    if store_id:
        headers["storeId"] = store_id
    return headers


class CollectionError(RuntimeError):
    """A safe failure message without request data, URLs or credentials."""


class AccessBlocked(CollectionError):
    """The server rejected access. Stop the run immediately."""


def _request_json(client: httpx.Client, url: str, params: dict, headers: dict) -> dict:
    for attempt in range(4):
        try:
            response = client.get(url, params=params, headers=headers, timeout=15, follow_redirects=False)
        except httpx.TransportError:
            if attempt == 3:
                raise CollectionError("Transport retry limit reached") from None
            time.sleep(2 ** attempt)
            continue
        if response.status_code in (202, 401, 403) or "x-amzn-waf-action" in response.headers:
            raise AccessBlocked(f"Access declined (HTTP {response.status_code})")
        if response.status_code in (429, 500, 502, 503, 504) and attempt < 3:
            try:
                delay = float(response.headers.get("Retry-After", 2 ** attempt))
            except ValueError:
                delay = 2 ** attempt
            if not math.isfinite(delay) or delay < 0 or delay > 30:
                raise CollectionError("Retry wait exceeds the supported budget")
            time.sleep(delay)
            continue
        if response.status_code != 200:
            raise CollectionError(f"Unexpected HTTP status {response.status_code}")
        try:
            data = response.json()
        except ValueError:
            raise CollectionError("Expected a JSON response") from None
        if not isinstance(data, dict):
            raise CollectionError("Expected a JSON object")
        return data
    raise AssertionError("Unreachable retry state")


def resolve_store_id(client: httpx.Client, lat: float, lng: float, postal_code: str) -> str:
    """Require postal and store evidence from an approved serviceability adapter."""
    data = _request_json(client, os.environ["ZEPTO_SERVICEABILITY_URL"],
                         {"latitude": lat, "longitude": lng}, _headers())
    store = data.get("storeId")
    postal = data.get("postalCode", data.get("pincode"))
    if data.get("serviceable") is not True or str(postal) != postal_code:
        raise CollectionError("Delivery serviceability or postal code could not be verified")
    if not isinstance(store, str) or not store.strip():
        raise CollectionError("Serviceability response lacks a store identifier")
    return store


def search_keyword(client: httpx.Client, store_id: str, keyword: str, page_number: int = 0) -> dict:
    return _request_json(
        client, os.environ["ZEPTO_SEARCH_URL"],
        {"query": keyword, "pageNumber": page_number, "mode": "AUTOSUGGEST"},
        _headers(store_id),
    )


def _product_items(raw: dict, page: int, store_id: str) -> list[dict]:
    if (
        not isinstance(raw.get("layout"), list)
        or type(raw.get("currentPage")) is not int or raw["currentPage"] != page
        or type(raw.get("hasReachedEnd")) is not bool
        or type(raw.get("pageProductCount")) is not int
        or type(raw.get("totalProductCount")) is not int
    ):
        raise CollectionError("Missing or inconsistent page metadata")
    items = []
    for widget in raw["layout"]:
        if not isinstance(widget, dict):
            raise CollectionError("Invalid search layout widget")
        node = widget
        for key in ("data", "resolver", "data"):
            node = node.get(key) if isinstance(node, dict) else None
        candidates = node.get("items") if isinstance(node, dict) else None
        if candidates is None:
            continue
        if not isinstance(candidates, list):
            raise CollectionError("Search items must be a list")
        for item in candidates:
            if not isinstance(item, dict):
                raise CollectionError("Invalid search item")
            if "productResponse" not in item:
                continue
            product = item["productResponse"]
            if not isinstance(product, dict) or not isinstance(product.get("product"), dict):
                raise CollectionError("Malformed product response")
            if product.get("storeId") != store_id:
                raise CollectionError("Product store does not match verified serviceability")
            if not all(isinstance(product["product"].get(key), str) and product["product"][key].strip() for key in ("name", "brand")):
                raise CollectionError("Product name or brand is missing")
            items.append(item)
    if raw["pageProductCount"] != len(items) or raw["totalProductCount"] < len(items):
        raise CollectionError("Product counts do not match the response")
    if not items and not (page == 0 and raw["hasReachedEnd"] and raw["totalProductCount"] == 0):
        raise CollectionError("Empty page could not be verified as a genuine empty result")
    return items


def parse_search_rows(locality: str, keyword: str, store_id: str, raw: dict, crawled_at: str,
                      *, page: int = 0, offset: int = 0, price_divisor: int = 1) -> list[dict]:
    rows = []
    for position, item in enumerate(_product_items(raw, page, store_id), start=offset + 1):
        product = item["productResponse"]
        name = product["product"]
        price = product.get("sellingPrice")
        if type(price) not in (int, float) or not math.isfinite(price) or price < 0:
            raise CollectionError("Product price is missing or invalid")
        sponsored = product.get("isSponsored", item.get("isSponsored"))
        if type(sponsored) is not bool:
            sponsored = product.get("sponsored", item.get("sponsored"))
        stock = product.get("outOfStock")
        units = product.get("availableQuantity")
        rows.append({
            "locality": locality, "keyword": keyword, "position": position,
            "product": name["name"], "brand": name["brand"],
            "sponsored": ("yes" if sponsored else "no") if type(sponsored) is bool else "",
            "price": round(price / price_divisor, 2),
            "in stock": ("no" if stock else "yes") if type(stock) is bool else "",
            "units available": units if type(units) is int and units >= 0 else "",
            "store_id": store_id, "crawled_at": crawled_at,
        })
    return rows


def _sample(raw: dict, items: list[dict]) -> dict:
    """Save a field-allowlisted excerpt without session or tracking fields."""
    safe_items = []
    for item in items[:5]:
        product = item["productResponse"]
        kept = {key: product[key] for key in (
            "storeId", "sellingPrice", "outOfStock", "availableQuantity", "isSponsored", "sponsored"
        ) if key in product and type(product[key]) in (str, int, float, bool)}
        kept["product"] = {key: product["product"][key] for key in ("brand", "name")}
        safe_items.append({"productResponse": kept})
    return {
        **{key: raw[key] for key in ("currentPage", "hasReachedEnd", "pageProductCount", "totalProductCount")},
        "layout": [{"data": {"resolver": {"data": {"items": safe_items}}}}],
        "sample_truncated": len(items) > len(safe_items),
    }


def _collect_combination(client: httpx.Client, locality: str, keyword: str, store: str,
                         *, divisor: int) -> tuple[list[dict], dict]:
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    rows = []
    sample = {}
    total = None
    for page in range(50):
        raw = search_keyword(client, store, keyword, page)
        page_rows = parse_search_rows(locality, keyword, store, raw, now,
                                      page=page, offset=len(rows), price_divisor=divisor)
        if page == 0:
            total = raw["totalProductCount"]
            sample = _sample(raw, _product_items(raw, page, store))
        elif raw["totalProductCount"] != total:
            raise CollectionError("Total result count changed across pages")
        rows.extend(page_rows)
        if raw["hasReachedEnd"]:
            if len(rows) != total:
                raise CollectionError("Final row count does not match total result count")
            return rows, sample
        time.sleep(0.5)
    raise CollectionError("Pagination limit reached before end of results")


def _load_coordinates(path: Path) -> dict[str, tuple[float, float]]:
    try:
        entries = json.loads(path.read_text())
    except (OSError, ValueError):
        raise CollectionError("Locations file must be readable JSON") from None
    if not isinstance(entries, dict):
        raise CollectionError("Locations file must map postal codes to verified coordinates")
    coordinates = {}
    for loc in LOCALITIES:
        postal = loc["postal_code"]
        point = entries.get(postal)
        if not isinstance(point, dict):
            raise CollectionError(f"Missing verified coordinates for {postal}")
        lat, lng = point.get("latitude"), point.get("longitude")
        if (
            type(lat) not in (int, float) or type(lng) not in (int, float)
            or not -90 <= lat <= 90 or not -180 <= lng <= 180
        ):
            raise CollectionError(f"Invalid coordinates for {postal}")
        coordinates[postal] = (lat, lng)
    return coordinates


def main() -> None:
    _load_dotenv_if_present()
    parser = argparse.ArgumentParser(description="Collect Zepto results using a provider-approved interface")
    parser.add_argument("--brand", default="Amul", help="Brand to count in the coverage report")
    parser.add_argument("--price-unit", choices=("rupee", "paise"), required=True,
                        help="Set the price unit documented by the approved interface")
    parser.add_argument("--locations-file", type=Path, required=True,
                        help="JSON mapping of assignment postal codes to verified delivery coordinates")
    parser.add_argument("--out", default="part1_zepto/output/zepto_results.csv")
    parser.add_argument("--raw-dir", default="part1_zepto/raw_responses")
    args = parser.parse_args()
    for name in ("ZEPTO_SERVICEABILITY_URL", "ZEPTO_SEARCH_URL"):
        target = urlsplit(os.environ.get(name, ""))
        if target.scheme != "https" or not target.hostname or target.username or target.password:
            parser.error(f"{name} must identify an approved HTTPS endpoint without URL credentials.")

    try:
        coordinates = _load_coordinates(args.locations_file)
    except CollectionError as exc:
        parser.error(str(exc))

    out_path, raw_dir = Path(args.out), Path(args.raw_dir)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    all_rows, coverage = [], []
    access_blocked = False
    samples = 0
    divisor = 100 if args.price_unit == "paise" else 1

    with httpx.Client() as client:
        for loc in LOCALITIES:
            locality = loc["locality"]
            store, location_error = None, None
            if not access_blocked:
                try:
                    postal = loc["postal_code"]
                    store = resolve_store_id(client, *coordinates[postal], postal)
                except CollectionError as exc:
                    access_blocked = isinstance(exc, AccessBlocked)
                    location_error = str(exc)
            for keyword in KEYWORDS:
                result = {"locality": locality, "keyword": keyword, "store_id": store, "rows": 0}
                coverage.append(result)
                if access_blocked or not store:
                    result.update(status="blocked" if access_blocked else "location_unverified",
                                  reason=location_error or "Stopped after an access rejection")
                    continue
                try:
                    rows, sample = _collect_combination(client, locality, keyword, store, divisor=divisor)
                except CollectionError as exc:
                    access_blocked = isinstance(exc, AccessBlocked)
                    result.update(status="blocked" if access_blocked else "failed", reason=str(exc))
                else:
                    complete = all(row["sponsored"] and row["in stock"] for row in rows)
                    result.update(status=("complete" if complete else "partial") if rows else "verified_empty",
                                  rows=len(rows))
                    all_rows.extend(rows)
                    if samples < 5 and rows:
                        raw_dir.mkdir(parents=True, exist_ok=True)
                        samples += 1
                        (raw_dir / f"sample_{samples:02d}.json").write_text(json.dumps(sample, indent=2))
                time.sleep(0.5)

    verified = sum(row["status"] in ("complete", "verified_empty") for row in coverage)
    csv_written = bool(all_rows) or verified == len(coverage)
    if csv_written:
        with out_path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=CSV_COLUMNS)
            writer.writeheader()
            writer.writerows(all_rows)
    report = {"required_combinations": len(coverage), "verified_combinations": verified,
              "csv_rows": len(all_rows), "csv_written": csv_written, "items": coverage}
    if args.brand:
        report["brand_focus"] = args.brand
        report["brand_rows"] = sum(row["brand"].casefold() == args.brand.casefold() for row in all_rows)
    (out_path.parent / "coverage_report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(f"Verified {verified}/{len(coverage)} combinations, {len(all_rows)} CSV rows")
    if verified != len(coverage):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
