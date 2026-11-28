"""Strict validation of QuickShelf /v1/search HTTP responses."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

PAGE_SIZE = 8
MAX_PAGES = 3


@dataclass
class ValidationResult:
    valid: bool
    quarantine: bool
    retryable: bool
    issue_type: str | None
    detail: str
    returned_store_id: str | None = None
    total: int | None = None
    has_next: bool | None = None
    results: list[dict[str, Any]] | None = None


def validate_search_response(
    *,
    requested_store: str,
    requested_keyword: str,
    requested_day: str,
    requested_page: int,
    http_status: int,
    payload: Any,
    expected_total_from_prev_page: int | None = None,
) -> ValidationResult:
    """Validate all structural, semantic, and identity invariants on a search page."""
    if http_status == 429:
        return ValidationResult(False, False, True, "rate_limited", "HTTP 429")
    if http_status in (500, 502, 503, 504):
        return ValidationResult(False, False, True, f"http_{http_status}", f"Upstream HTTP {http_status}")
    if http_status != 200:
        return ValidationResult(False, False, False, f"http_{http_status}", f"Unexpected HTTP {http_status}")

    if not isinstance(payload, dict):
        return ValidationResult(False, False, True, "invalid_json_root", "Response root is not a JSON object")

    required_keys = {"store_id", "keyword", "day", "page", "total", "has_next", "results"}
    missing = required_keys - set(payload.keys())
    if missing:
        # Soft failure signature: HTTP 200 missing 'total'
        return ValidationResult(
            False,
            False,
            True,
            "missing_required_fields",
            f"HTTP 200 missing fields: {sorted(missing)}",
            returned_store_id=payload.get("store_id"),
        )

    returned_store = payload.get("store_id")
    if returned_store != requested_store:
        return ValidationResult(
            False,
            True,
            False,
            "store_id_mismatch",
            f"Requested store={requested_store} but received store_id={returned_store}",
            returned_store_id=str(returned_store),
        )

    if payload.get("keyword") != requested_keyword:
        return ValidationResult(
            False,
            True,
            False,
            "keyword_mismatch",
            f"Requested keyword={requested_keyword} but received {payload.get('keyword')}",
            returned_store_id=str(returned_store),
        )

    if payload.get("day") != requested_day:
        return ValidationResult(
            False,
            True,
            False,
            "day_mismatch",
            f"Requested day={requested_day} but received {payload.get('day')}",
            returned_store_id=str(returned_store),
        )

    if payload.get("page") != requested_page:
        return ValidationResult(
            False,
            True,
            False,
            "page_mismatch",
            f"Requested page={requested_page} but received {payload.get('page')}",
            returned_store_id=str(returned_store),
        )

    total = payload.get("total")
    if not isinstance(total, int) or isinstance(total, bool) or total < 0:
        return ValidationResult(
            False, False, True, "invalid_total", f"Invalid total={total!r}", returned_store_id=str(returned_store)
        )

    if expected_total_from_prev_page is not None and total != expected_total_from_prev_page:
        return ValidationResult(
            False,
            True,
            False,
            "inconsistent_total",
            f"Page 1 reported total={expected_total_from_prev_page}, page {requested_page} reported {total}",
            returned_store_id=str(returned_store),
        )

    has_next = payload.get("has_next")
    if not isinstance(has_next, bool):
        return ValidationResult(
            False, False, True, "invalid_has_next", f"Invalid has_next={has_next!r}", returned_store_id=str(returned_store)
        )

    results = payload.get("results")
    if not isinstance(results, list):
        return ValidationResult(
            False, False, True, "invalid_results_type", "results is not a list", returned_store_id=str(returned_store)
        )

    # Expected count on this page
    if total == 0:
        if len(results) != 0 or has_next:
            return ValidationResult(
                False,
                True,
                False,
                "invalid_empty_pagination",
                f"total=0 but len(results)={len(results)}, has_next={has_next}",
                returned_store_id=str(returned_store),
            )
        return ValidationResult(True, False, False, None, "valid_empty", str(returned_store), 0, False, [])

    start_idx = (requested_page - 1) * PAGE_SIZE
    expected_len = min(PAGE_SIZE, max(0, total - start_idx))
    if len(results) != expected_len:
        return ValidationResult(
            False,
            False,
            True,
            "unexpected_result_count",
            f"Expected {expected_len} results for page={requested_page}, total={total}, got {len(results)}",
            returned_store_id=str(returned_store),
        )

    expected_has_next = (requested_page < MAX_PAGES) and (requested_page * PAGE_SIZE < total)
    if has_next != expected_has_next:
        return ValidationResult(
            False,
            False,
            True,
            "pagination_inconsistency",
            f"has_next={has_next} inconsistent with page={requested_page}, total={total}",
            returned_store_id=str(returned_store),
        )

    seen_positions: set[int] = set()
    seen_products: set[str] = set()
    min_pos = start_idx + 1
    max_pos = start_idx + expected_len

    for item in results:
        if not isinstance(item, dict):
            return ValidationResult(False, False, True, "invalid_item", "Result item is not an object", str(returned_store))
        pos = item.get("position")
        pid = item.get("product_id")
        title = item.get("title")
        brand = item.get("brand")
        price = item.get("price")
        mrp = item.get("mrp")
        in_stock = item.get("in_stock")
        sponsored = item.get("sponsored")

        if not isinstance(pos, int) or isinstance(pos, bool) or not (min_pos <= pos <= max_pos):
            return ValidationResult(
                False, False, True, "invalid_position", f"Position {pos!r} outside [{min_pos}, {max_pos}]", str(returned_store)
            )
        if pos in seen_positions:
            return ValidationResult(False, True, False, "duplicate_position", f"Duplicate position {pos}", str(returned_store))
        seen_positions.add(pos)

        if not isinstance(pid, str) or not pid:
            return ValidationResult(False, False, True, "invalid_product_id", f"Bad product_id {pid!r}", str(returned_store))
        if pid in seen_products:
            return ValidationResult(False, True, False, "duplicate_product_id", f"Duplicate product_id {pid}", str(returned_store))
        seen_products.add(pid)

        if not isinstance(title, str) or not isinstance(brand, str):
            return ValidationResult(False, False, True, "invalid_strings", "title or brand not string", str(returned_store))
        if not isinstance(price, int) or not isinstance(mrp, int) or price < 0 or mrp < 0:
            return ValidationResult(False, False, True, "invalid_price", f"Bad price={price!r}, mrp={mrp!r}", str(returned_store))
        if not isinstance(in_stock, bool) or not isinstance(sponsored, bool):
            return ValidationResult(False, False, True, "invalid_booleans", "in_stock or sponsored not bool", str(returned_store))

    return ValidationResult(
        True,
        False,
        False,
        None,
        "ok",
        returned_store_id=str(returned_store),
        total=total,
        has_next=has_next,
        results=results,
    )
