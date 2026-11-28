"""CLI entrypoint for the resumable QuickShelf crawler."""

from __future__ import annotations

import argparse
import asyncio
import logging
import signal
import time
from typing import Any

from backend.app.crawler.quickshelf_crawler import QuickShelfCrawler


def main() -> None:
    parser = argparse.ArgumentParser(description="Netr Shelf Intelligence — QuickShelf Crawler")
    parser.add_argument("--base-url", default=None)
    parser.add_argument("--db-path", default=None)
    parser.add_argument("--concurrency", type=int, default=8)
    parser.add_argument("--rate-limit", type=float, default=10.5)
    parser.add_argument("--max-attempts", type=int, default=5)
    parser.add_argument("--retry-exhausted", action="store_true")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")

    crawler = QuickShelfCrawler(
        base_url=args.base_url,
        db_path=args.db_path,
        concurrency=args.concurrency,
        rate_limit=args.rate_limit,
        max_attempts=args.max_attempts,
        retry_exhausted=args.retry_exhausted,
    )

    def _on_sig(signum: int, _frame: Any) -> None:
        print(f"\nReceived signal {signum}; shutting down gracefully...")
        crawler.request_stop()

    signal.signal(signal.SIGINT, _on_sig)
    signal.signal(signal.SIGTERM, _on_sig)

    t0 = time.monotonic()
    summary = asyncio.run(crawler.run())
    print(f"Crawl finished in {time.monotonic() - t0:.1f}s: {summary}")


if __name__ == "__main__":
    main()
