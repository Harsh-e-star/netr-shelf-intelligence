"""Export or restore a sanitized gzipped JSON snapshot of QuickShelf data for fast fresh-clone evaluation."""

from __future__ import annotations

import argparse
import gzip
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend.app.config import get_settings
from backend.app.database.db import connect, init_db, transaction

TABLES = ["stores", "keywords", "crawl_runs", "crawl_tasks", "crawl_pages", "search_results", "quality_issues"]
DEFAULT_SNAPSHOT = ROOT / "data" / "quickshelf_snapshot.json.gz"


def export_snapshot(out_path: Path) -> None:
    conn = connect(get_settings().database_path, readonly=True)
    try:
        payload = {}
        for t in TABLES:
            rows = [dict(r) for r in conn.execute(f"SELECT * FROM {t}").fetchall()]
            payload[t] = rows
    finally:
        conn.close()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with gzip.open(out_path, "wt", encoding="utf-8") as f:
        json.dump(payload, f)
    print(f"Exported snapshot to {out_path} ({out_path.stat().st_size} bytes)")


def restore_snapshot(in_path: Path) -> None:
    with gzip.open(in_path, "rt", encoding="utf-8") as f:
        payload = json.load(f)

    db_path = get_settings().database_path
    if db_path.exists():
        db_path.unlink()
    conn = connect(db_path)
    init_db(conn)
    try:
        with transaction(conn):
            for t in TABLES:
                rows = payload.get(t, [])
                if not rows:
                    continue
                cols = list(rows[0].keys())
                placeholders = ",".join("?" for _ in cols)
                col_sql = ",".join(cols)
                conn.executemany(
                    f"INSERT INTO {t} ({col_sql}) VALUES ({placeholders})",
                    [[r[c] for c in cols] for r in rows],
                )
        print(f"Restored snapshot into {db_path} ({sum(len(payload.get(t, [])) for t in TABLES)} rows)")
    finally:
        conn.close()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["export", "restore"])
    ap.add_argument("--path", default=str(DEFAULT_SNAPSHOT))
    args = ap.parse_args()
    p = Path(args.path)
    if args.action == "export":
        export_snapshot(p)
    else:
        restore_snapshot(p)


if __name__ == "__main__":
    main()
