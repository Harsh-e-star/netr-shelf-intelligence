import { useEffect, useState, type ReactNode } from "react";
import { AlertCircle, Bot, ChevronDown, ChevronRight, Info, Send, ShieldCheck, Sparkles, X } from "lucide-react";
import type { AskResponse } from "../types/dashboard";

interface Props {
  open: boolean;
  onClose: () => void;
  filters: {
    reportingDate: string | null;
    startDay: string;
    endDay: string;
    city: string;
    storeId: string;
    keyword: string;
  };
}

const SUGGESTIONS = [
  "How did we do on protein bar this week?",
  "Which competitor gained the most first-screen visibility?",
  "Where are Peakfuel products repeatedly out of stock?",
  "Is our data complete for November 9?",
  "How much revenue did we lose?",
];

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, idx) => {
    if (p.startsWith("**") && p.endsWith("**")) {
      return <strong key={idx} className="font-semibold text-slate-900">{p.slice(2, -2)}</strong>;
    }
    if (p.startsWith("`") && p.endsWith("`")) {
      return <code key={idx} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-emerald-900">{p.slice(1, -1)}</code>;
    }
    return p;
  });
}

function FormattedAnswer({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("|") && i + 1 < lines.length && lines[i + 1].includes("---")) {
      const headers = line.split("|").map((c) => c.trim()).filter(Boolean);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i].split("|").map((c) => c.trim()).filter(Boolean));
        i++;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded border border-slate-200">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-2 py-1 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-t border-slate-100">
                  {r.map((c, ci) => (
                    <td key={ci} className="px-2 py-1 tabular-nums">{renderInlineBold(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      blocks.push(
        <div key={i} className="flex gap-1.5 pl-1 text-xs leading-relaxed text-slate-700">
          <span className="text-emerald-700">•</span>
          <span>{renderInlineBold(line.trim().slice(2))}</span>
        </div>
      );
    } else if (line.trim()) {
      blocks.push(
        <p key={i} className="text-xs leading-relaxed text-slate-700">
          {renderInlineBold(line)}
        </p>
      );
    }
    i++;
  }
  return <div className="space-y-1.5">{blocks}</div>;
}

export function AskDrawer({ open, onClose, filters }: Props) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ q: string; res: AskResponse }>>([]);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeScope = [
    filters.city || "All Cities",
    filters.storeId || "All Stores",
    filters.keyword || "All Keywords",
    filters.startDay || filters.endDay ? `${filters.startDay || "Start"} → ${filters.endDay || "End"}` : "Nov 1 → Nov 14",
  ].join(" · ");

  async function ask(question: string) {
    const q = question.trim();
    if (!q || loading) return;
    setLoading(true);
    setReqError(null);
    try {
      const resp = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          reporting_date: filters.reportingDate,
          start_day: filters.startDay || null,
          end_day: filters.endDay || null,
          city: filters.city || null,
          store_id: filters.storeId || null,
          keyword: filters.keyword || null,
        }),
      });
      if (!resp.ok) throw new Error(`Request failed (HTTP ${resp.status})`);
      const data: AskResponse = await resp.json();
      setHistory((prev) => [{ q, res: data }, ...prev]);
      setInput("");
    } catch (err) {
      setReqError(err instanceof Error ? err.message : "Failed to reach AI endpoint");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/20 backdrop-blur-[1px]">
      <div className="flex-1" onClick={onClose} />
      <aside
        aria-label="Netr AI Analyst"
        className="flex h-full w-full max-w-lg flex-col border-l border-[#d8e5de] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Netr AI Analyst</h2>
              <p className="text-[11px] text-slate-500">Read-only deterministic tool calling</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close AI Analyst"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-[#f6faf8] px-5 py-2 text-[11px] text-slate-600">
          <span className="font-semibold text-emerald-950">Active Scope:</span> {activeScope}
        </div>

        <div className="border-b border-slate-100 px-5 py-3">
          <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
            <Sparkles className="h-3 w-3 text-emerald-600" /> Quick Prompts
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                disabled={loading}
                className="rounded-md border border-[#d8e5de] bg-white px-2.5 py-1 text-left text-xs text-slate-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50/40 hover:text-emerald-950 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {reqError && (
            <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{reqError}</span>
            </div>
          )}

          {loading && (
            <div className="space-y-2 rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="text-xs font-medium text-emerald-900">Executing deterministic analytics tools...</div>
              <div className="h-2.5 w-3/4 animate-pulse rounded bg-emerald-200/70" />
              <div className="h-2.5 w-1/2 animate-pulse rounded bg-emerald-200/50" />
            </div>
          )}

          {history.length === 0 && !loading && (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-4 text-xs leading-relaxed text-slate-600">
              Ask about visibility trends, keyword losses, competitor displacement, search-observed stock, or data coverage. Unsupported metrics (revenue, sales, ROAS) are explicitly refused.
            </div>
          )}

          {history.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mb-2 text-xs font-semibold text-[#064e3b]">{item.q}</div>
              <FormattedAnswer text={item.res.answer} />

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-800">
                  <ShieldCheck className="h-3 w-3" /> {item.res.provider}
                </span>
                <span>
                  Window: {item.res.interpreted_date_range[0]} → {item.res.interpreted_date_range[1]}
                </span>
              </div>

              {item.res.limitations.length > 0 && (
                <div className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-500">
                  <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                  <span>{item.res.limitations[0]}</span>
                </div>
              )}

              {item.res.tool_traces.length > 0 && (
                <div className="mt-2">
                  <button
                    onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 hover:underline"
                  >
                    {expandedIdx === idx ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                    Inspect Tool Evidence ({item.res.tool_traces.map((t) => t.tool).join(", ")})
                  </button>
                  {expandedIdx === idx && (
                    <pre className="mt-1.5 max-h-52 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-700">
                      {JSON.stringify(item.res.tool_traces, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex gap-2 border-t border-slate-200 bg-white px-5 py-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about Peakfuel..."
            className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#065f46] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#064e3b] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> Ask
          </button>
        </form>
      </aside>
    </div>
  );
}
