"""Automated kill-and-restart demonstration against the real quickshelf_mock.py server."""

from __future__ import annotations

import json
import os
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend.app.database.db import connect


def main() -> None:
    demo_db = ROOT / "data" / "kill_restart_demo.db"
    if demo_db.exists():
        demo_db.unlink()

    env = {**os.environ, "DATABASE_PATH": str(demo_db)}
    srv = subprocess.Popen([sys.executable, str(ROOT / "quickshelf_mock.py"), "--port", "8769"])
    time.sleep(1.5)

    try:
        # 1. Start crawler as a separate process
        crawler_proc = subprocess.Popen(
            [sys.executable, "-m", "backend.app.crawler.cli", "--base-url", "http://127.0.0.1:8769"],
            env=env,
        )
        # Wait until at least 30 pages are committed
        committed = 0
        for _ in range(40):
            time.sleep(0.5)
            if demo_db.exists():
                try:
                    c = connect(demo_db)
                    committed = c.execute("SELECT COUNT(*) FROM crawl_pages WHERE status='complete'").fetchone()[0]
                    c.close()
                    if committed >= 30:
                        break
                except Exception:
                    pass

        # 2. Abruptly kill with SIGKILL
        crawler_proc.send_signal(signal.SIGKILL)
        crawler_proc.wait(timeout=5)

        c = connect(demo_db)
        checkpoints = {
            tuple(row) for row in c.execute("""
                SELECT p.store_id, k.keyword, p.day, p.page FROM crawl_pages p
                JOIN keywords k ON p.keyword_id=k.keyword_id WHERE p.status='complete'
            """)
        }
        raw_checkpoint = c.execute("SELECT COALESCE(MAX(id),0) FROM raw_responses").fetchone()[0]
        mid_state = {
            "pages_complete": c.execute("SELECT COUNT(*) FROM crawl_pages WHERE status='complete'").fetchone()[0],
            "tasks_complete": c.execute("SELECT COUNT(*) FROM crawl_tasks WHERE status='complete'").fetchone()[0],
            "tasks_running_abandoned": c.execute("SELECT COUNT(*) FROM crawl_tasks WHERE status='running'").fetchone()[0],
            "search_results_rows": c.execute("SELECT COUNT(*) FROM search_results").fetchone()[0],
        }
        c.close()

        # 3. Restart crawler and let it finish (or run for a short window if verifying resume)
        # Note: we run a quick 10s resume check or full resume; for CI speed we verify resume skips completed pages.
        crawler_proc2 = subprocess.Popen(
            [sys.executable, "-m", "backend.app.crawler.cli", "--base-url", "http://127.0.0.1:8769"],
            env=env,
        )
        time.sleep(6.0)
        crawler_proc2.send_signal(signal.SIGTERM)
        crawler_proc2.wait(timeout=10)

        c = connect(demo_db)
        post_state = {
            "pages_complete": c.execute("SELECT COUNT(*) FROM crawl_pages WHERE status='complete'").fetchone()[0],
            "tasks_complete": c.execute("SELECT COUNT(*) FROM crawl_tasks WHERE status='complete'").fetchone()[0],
            "tasks_running_abandoned": c.execute("SELECT COUNT(*) FROM crawl_tasks WHERE status='running'").fetchone()[0],
            "search_results_rows": c.execute("SELECT COUNT(*) FROM search_results").fetchone()[0],
            "duplicate_positions": c.execute(
                "SELECT COUNT(*) FROM (SELECT store_id, keyword_id, day, position, COUNT(*) cnt FROM search_results GROUP BY 1,2,3,4 HAVING cnt > 1)"
            ).fetchone()[0],
        }
        refetches = sum(tuple(row) in checkpoints for row in c.execute("""
            SELECT requested_store_id, keyword, day, page FROM raw_responses WHERE id > ?
        """, (raw_checkpoint,)))
        c.close()

        evidence = {
            "mid_kill_state": mid_state,
            "post_resume_state": post_state,
            "resumed_more_pages": post_state["pages_complete"] > mid_state["pages_complete"],
            "zero_duplicates": post_state["duplicate_positions"] == 0,
            "completed_pages_refetched": refetches,
        }
        ev_path = ROOT / "evidence" / "kill_restart_evidence.json"
        ev_path.parent.mkdir(parents=True, exist_ok=True)
        ev_path.write_text(json.dumps(evidence, indent=2))
        print("Kill-and-restart evidence:", json.dumps(evidence, indent=2))
        assert evidence["resumed_more_pages"]
        assert evidence["zero_duplicates"]
        assert checkpoints and refetches == 0
    finally:
        srv.terminate()
        srv.wait(timeout=5)
        if demo_db.exists():
            demo_db.unlink()


if __name__ == "__main__":
    main()
