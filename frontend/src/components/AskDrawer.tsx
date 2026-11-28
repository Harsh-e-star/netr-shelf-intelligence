import { useEffect, useRef, useState } from "react";
import { Bot, Copy, Send, X } from "lucide-react";
import AnalystMarkdown from "./AnalystMarkdown";
import AnalystMetrics from "./AnalystMetrics";
import type { AskResponse } from "../types/dashboard";

interface ReportFilters {
  reportingDate: string | null;
  startDay: string;
  endDay: string;
  city: string;
  storeId: string;
  keyword: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  filters: ReportFilters;
}

function scopeLabel(filters: ReportFilters, dates?: AskResponse["interpreted_date_range"]) {
  const [start, end] = dates ?? [filters.startDay, filters.endDay];
  return [
    filters.city || "All cities",
    filters.storeId || "All stores",
    filters.keyword || "All keywords",
    start || end ? `${start || "Start"} → ${end || "End"}` : "Full reporting window",
  ].join(" · ");
}

const SUGGESTIONS = [
  "Which keywords lost the most visibility?",
  "Which competitor gained the most first-screen visibility?",
  "Where are Peakfuel products repeatedly out of stock?",
  "How does Bengaluru compare with other cities?",
];

export default function AskDrawer({ open, onClose, filters }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = useRef<HTMLElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState("");
  const [failure, setFailure] = useState<{ question: string; message: string; filters: ReportFilters } | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [history, setHistory] = useState<Array<{ question: string; scope: string; response: AskResponse }>>([]);

  useEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    if (open) {
      panel.showModal();
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        panel.close();
        document.body.style.overflow = previousOverflow;
      };
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (pending || failure) status.current?.scrollIntoView({ block: "nearest" });
    else latest.current?.scrollIntoView({ block: "start" });
  }, [open, history, pending, failure]);

  async function ask(question: string, requestFilters = filters) {
    const trimmed = question.trim();
    if (!trimmed || pending) return;
    setPending(trimmed);
    setFailure(null);
    setCopyStatus("");
    try {
      const result = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(100_000),
        body: JSON.stringify({
          question: trimmed,
          reporting_date: requestFilters.reportingDate,
          start_day: requestFilters.startDay || null,
          end_day: requestFilters.endDay || null,
          city: requestFilters.city || null,
          store_id: requestFilters.storeId || null,
          keyword: requestFilters.keyword || null,
        }),
      });
      if (!result.ok) throw new Error(`Request failed (HTTP ${result.status}).`);
      const response: AskResponse = await result.json();
      setHistory((items) => [
        ...items,
        { question: trimmed, scope: scopeLabel(requestFilters, response.interpreted_date_range), response },
      ]);
      setInput("");
    } catch (error) {
      setFailure({
        question: trimmed,
        filters: requestFilters,
        message: error instanceof Error ? error.message : "Unable to reach the analyst.",
      });
    } finally {
      setPending("");
    }
  }

  async function copyAnswer(answer: string) {
    try {
      await navigator.clipboard.writeText(answer);
      setCopyStatus("Answer copied.");
    } catch {
      setCopyStatus("Copy failed. Select the answer text to copy it.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="analyst-dialog"
      aria-labelledby="analyst-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="analyst-shell">
        <header className="analyst-header">
          <span className="brand-symbol" aria-hidden="true">
            <Bot size={18} />
          </span>
          <div>
            <h2 id="analyst-title">AI Analyst</h2>
            <p>Peakfuel · QuickShelf · Tool-grounded</p>
          </div>
          <button type="button" className="secondary-control" aria-label="Close AI Analyst" onClick={onClose}>
            <X size={17} aria-hidden="true" />
          </button>
        </header>
        <p className="analyst-scope">
          <strong>Active scope</strong> {scopeLabel(filters)}
        </p>
        <div className="analyst-history" role="log" aria-label="Analysis history">
          {!history.length && !pending && (
            <section className="analyst-suggestions">
              <h3>What would you like to investigate?</h3>
              {SUGGESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  className="secondary-control"
                  onClick={() => void ask(question)}
                >
                  {question}
                </button>
              ))}
            </section>
          )}
          {history.map(({ question, scope: itemScope, response }, index) => {
            const isFallback = response.provider === "deterministic-fallback";
            const providerText = isFallback
              ? "Deterministic fallback"
              : response.provider === "guardrail"
                ? "Scope guardrail"
                : `${response.provider}${response.model ? ` · ${response.model}` : ""}`;
            return (
              <article
                className="analyst-message"
                key={index}
                ref={index === history.length - 1 ? latest : undefined}
              >
                <header className="analyst-question">
                  <h3>{question}</h3>
                  <p className="message-scope">{itemScope}</p>
                </header>
                <AnalystMarkdown answer={response.answer} />
                {response.grounded && <AnalystMetrics traces={response.tool_traces} />}
                <div className="analyst-meta">
                  <span className={isFallback ? "analyst-badge-fallback" : undefined}>{providerText}</span>
                  {response.grounded && response.tool_traces.length > 0 && (
                    <span className="analyst-badge-grounded">Tool-grounded</span>
                  )}
                  <button
                    type="button"
                    className="text-control"
                    onClick={() => void copyAnswer(response.answer)}
                    aria-label="Copy answer"
                  >
                    <Copy size={14} aria-hidden="true" /> Copy
                  </button>
                </div>
                {response.error && <p className="analyst-notice">{response.error}</p>}
                {response.limitations.length > 0 && (
                  <details className="analyst-evidence">
                    <summary>Data quality and methodology</summary>
                    <ul className="analyst-limitations">
                      {response.limitations.map((limit) => (
                        <li key={limit}>{limit}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {response.tool_traces.length > 0 && (
                  <details className="analyst-evidence">
                    <summary>Tool evidence ({response.tool_traces.length})</summary>
                    {response.tool_traces.map((trace, traceIndex) => (
                      <details key={traceIndex}>
                        <summary>{trace.tool.replace(/_/g, " ")}</summary>
                        <pre tabIndex={0} aria-label="Tool arguments and result">
                          {JSON.stringify({ arguments: trace.arguments, result: trace.result }, null, 2)}
                        </pre>
                      </details>
                    ))}
                  </details>
                )}
              </article>
            );
          })}
          <div ref={status}>
            {pending && (
              <div className="analyst-pending" role="status">
                <strong>Analyzing “{pending}”</strong>
                <span className="text-xs text-[#475569]">Querying deterministic shelf analytics tools…</span>
              </div>
            )}
            {failure && (
              <div className="error-panel" role="alert">
                <span>{failure.message}</span>
                <button
                  type="button"
                  className="secondary-control"
                  onClick={() => void ask(failure.question, failure.filters)}
                >
                  Retry question
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="analyst-copy-status" role="status">
          {copyStatus}
        </div>
        <form
          className="analyst-form"
          onSubmit={(event) => {
            event.preventDefault();
            void ask(input);
          }}
        >
          <label className="sr-only" htmlFor="analyst-question">
            Question for the AI analyst
          </label>
          <input
            id="analyst-question"
            maxLength={1000}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about Peakfuel…"
          />
          <button className="primary-control" type="submit" disabled={Boolean(pending) || !input.trim()}>
            <Send size={15} aria-hidden="true" /> Ask
          </button>
        </form>
      </div>
    </dialog>
  );
}
