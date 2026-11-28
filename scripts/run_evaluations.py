"""Run the 30-question AI evaluation suite with independent SQL numerical verification."""

from __future__ import annotations

import argparse
import asyncio
import json
import math
import sys
import time
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend.app.ai.assistant import answer_question
from backend.app.config import get_settings
from backend.app.database.db import connect
from backend.app.schemas.models import AskRequest


def _independent_sql_ground_truth(db_path: Path) -> dict:
    conn = connect(db_path, readonly=True)
    try:
        w_map = {r: 1.0 / math.log2(r + 1) for r in range(1, 9)}
        denom = sum(w_map.values())
        rows = conn.execute(
            """
            SELECT ct.store_id, ct.keyword_id, k.monthly_searches, ct.day, sr.position, sr.sponsored
            FROM crawl_tasks ct
            JOIN keywords k ON k.keyword_id = ct.keyword_id
            LEFT JOIN search_results sr
              ON sr.store_id=ct.store_id AND sr.keyword_id=ct.keyword_id AND sr.day=ct.day
             AND sr.position <= 8 AND sr.brand = 'Peakfuel'
            WHERE ct.first_screen_complete = 1 AND ct.identity_valid = 1
            """
        ).fetchall()
        cell_vis = defaultdict(lambda: [0.0, 0.0, 0])
        for r in rows:
            key = (r["store_id"], r["keyword_id"], r["day"])
            cell_vis[key][2] = r["monthly_searches"]
            if r["position"] is not None:
                cell_vis[key][1 if r["sponsored"] else 0] += 100.0 * w_map[r["position"]] / denom
        tot_w = sum(v[2] for v in cell_vis.values()) or 1
        org_v = round(sum(v[0] * v[2] for v in cell_vis.values()) / tot_w, 2)
        spon_v = round(sum(v[1] * v[2] for v in cell_vis.values()) / tot_w, 2)
        return {
            "total_tasks": conn.execute("SELECT COUNT(*) FROM crawl_tasks").fetchone()[0],
            "first_screen_measured": conn.execute("SELECT COUNT(*) FROM crawl_tasks WHERE first_screen_complete=1 AND identity_valid=1").fetchone()[0],
            "partial_searches": conn.execute("SELECT COUNT(*) FROM crawl_tasks WHERE status='partial'").fetchone()[0],
            "overall_total_visibility": round(org_v + spon_v, 2),
            "overall_organic_visibility": org_v,
            "overall_sponsored_visibility": spon_v,
        }
    finally:
        conn.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run 30-question AI evaluation suite")
    parser.add_argument("--require-live", action="store_true", help="Fail if LLM_API_KEY is not configured")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "evaluations")
    args = parser.parse_args()

    eval_dir = args.output_dir
    eval_dir.mkdir(parents=True, exist_ok=True)
    questions = json.loads((ROOT / "evaluations" / "questions.json").read_text())
    settings = get_settings()

    if args.require_live and not settings.llm_api_key:
        print("ERROR: --require-live specified, but no LLM_API_KEY / GEMINI_API_KEY / OPENAI_API_KEY is set in .env or environment.", file=sys.stderr)
        sys.exit(2)

    gt = _independent_sql_ground_truth(settings.database_path)

    expected_answers = {
        "ground_truth_snapshot": gt,
        "expectations": [
            {
                "id": q["id"],
                "category": q["category"],
                "expected_tool": q.get("expected_tool"),
                "expect_refusal": q.get("expect_refusal", False),
            }
            for q in questions
        ],
    }
    (eval_dir / "expected_answers.json").write_text(json.dumps(expected_answers, indent=2))

    results = []
    passed = 0
    fallbacks = 0
    latencies_ms = []

    for q in questions:
        t0 = time.monotonic()
        resp = asyncio.run(answer_question(AskRequest(question=q["question"])))
        if settings.llm_api_key and not q.get("expect_refusal"):
            time.sleep(1.0)
        elapsed_ms = round((time.monotonic() - t0) * 1000.0, 1)
        latencies_ms.append(elapsed_ms)
        tools_used = [t.tool for t in resp.tool_traces]
        numerical_ok = True

        if resp.error or (settings.llm_api_key and not q.get("expect_refusal") and resp.provider == "deterministic-fallback"):
            fallbacks += 1

        if q.get("expect_refusal"):
            ok = resp.provider == "guardrail" and len(tools_used) == 0
        else:
            exp_tool = q.get("expected_tool")
            ok = resp.grounded and (exp_tool is None or exp_tool in tools_used)
            if settings.llm_api_key and resp.provider == "deterministic-fallback":
                ok = False  # Do not silently pass fallback when live LLM was expected
            if q["id"] in ("Q01", "Q02"):
                vis_trace = next((t for t in resp.tool_traces if t.tool == "get_visibility"), None)
                res_dict = vis_trace.result if vis_trace else None
                if isinstance(res_dict, dict):
                    numerical_ok = (
                        abs((res_dict.get("total_visibility") or 0) - gt["overall_total_visibility"]) <= 0.05
                        and abs((res_dict.get("organic_visibility") or 0) - gt["overall_organic_visibility"]) <= 0.05
                    )
                else:
                    numerical_ok = False
            elif q["id"] == "Q23":
                dq_trace = next((t for t in resp.tool_traces if t.tool == "get_data_quality"), None)
                res_dict = dq_trace.result if dq_trace else None
                if isinstance(res_dict, dict):
                    numerical_ok = (
                        res_dict.get("first_screen_measured") == gt["first_screen_measured"]
                        and res_dict.get("partial_searches") == gt["partial_searches"]
                    )
                else:
                    numerical_ok = False
            ok = ok and numerical_ok

        if ok:
            passed += 1
        results.append(
            {
                "id": q["id"],
                "category": q["category"],
                "question": q["question"],
                "provider": resp.provider,
                "model": resp.model,
                "latency_ms": elapsed_ms,
                "tools_used": tools_used,
                "tool_arguments": [t.arguments for t in resp.tool_traces],
                "grounded": resp.grounded,
                "numerical_checked": q["id"] in {"Q01", "Q02", "Q23"},
                "numerical_ok": numerical_ok,
                "error": resp.error,
                "interpreted_date_range": resp.interpreted_date_range,
                "passed": ok,
                "answer_preview": resp.answer[:200],
            }
        )

    is_live = bool(settings.llm_api_key)
    mode = settings.llm_provider if is_live else "deterministic-fallback"
    avg_ms = round(sum(latencies_ms) / len(latencies_ms), 1) if latencies_ms else 0.0

    summary = {
        "llm_live_evaluated": is_live,
        "mode": mode,
        "total_questions": len(questions),
        "passed": passed,
        "pass_rate_pct": round(100.0 * passed / len(questions), 1),
        "fallbacks": fallbacks,
        "avg_latency_ms": avg_ms,
        "results": results,
    }

    prefix = "live_" if is_live else "deterministic_"
    (eval_dir / f"{prefix}results.json").write_text(json.dumps(summary, indent=2))
    (eval_dir / "results.json").write_text(json.dumps(summary, indent=2))

    report_lines = [
        f"# AI Evaluation Report ({'Live LLM' if is_live else 'Deterministic Fallback'})",
        "",
        f"- **Mode**: `{mode}` (Live LLM evaluated: `{is_live}`)",
        f"- **Questions**: `{passed}/{len(questions)}` passed (`{summary['pass_rate_pct']}%`)",
        f"- **Fallbacks**: `{fallbacks}` · **Avg Latency**: `{avg_ms} ms`",
        "",
        "| ID | Category | Provider | Latency (ms) | Tools Used | Numerical Check | Passed |",
        "|---|---|---|---|---|---|---|",
    ]
    for r in results:
        report_lines.append(
            f"| {r['id']} | {r['category']} | {r['provider']} | {r['latency_ms']} | {', '.join(r['tools_used']) or 'guardrail'} | {r['numerical_ok'] if r['numerical_checked'] else '—'} | {r['passed']} |"
        )
    report_md = "\n".join(report_lines)
    (eval_dir / f"{prefix}report.md").write_text(report_md)
    (eval_dir / "report.md").write_text(report_md)
    print(f"Evaluation complete: {passed}/{len(questions)} passed ({mode}, fallbacks={fallbacks}, avg={avg_ms}ms)")


if __name__ == "__main__":
    main()
