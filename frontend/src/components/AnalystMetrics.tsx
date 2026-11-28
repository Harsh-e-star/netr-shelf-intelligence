import type { AskResponse } from "../types/dashboard";

interface Metric { label: string; value: number }
type Trace = AskResponse["tool_traces"][number];

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function percent(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function extract(trace: Trace): { title: string; unit: string; rows: Metric[] } | undefined {
  const result = record(trace.result);
  if (result.error) return;
  if (trace.tool === "get_visibility" && percent(result.organic_visibility) && percent(result.sponsored_visibility)) {
    return { title: "Visibility by placement", unit: "%", rows: [
      { label: "Organic", value: result.organic_visibility },
      { label: "Sponsored", value: result.sponsored_visibility },
    ] };
  }
  if (trace.tool === "get_competitor_changes" && Array.isArray(result.brands)) {
    const rows = result.brands.map(record).flatMap((row) =>
      typeof row.brand === "string" && percent(row.total_visibility) ? [{ label: row.brand, value: row.total_visibility }] : [],
    ).slice(0, 5);
    if (rows.length >= 2) return { title: "First-screen visibility by brand", unit: "%", rows };
  }
  if (trace.tool === "get_top_movers" && Array.isArray(result.losers)) {
    const rows = result.losers.map(record).flatMap((row) =>
      typeof row.keyword === "string" && typeof row.visibility_change_pp === "number" &&
      row.visibility_change_pp < 0 && row.visibility_change_pp >= -100
        ? [{ label: row.keyword, value: row.visibility_change_pp }] : [],
    ).slice(0, 5);
    if (rows.length >= 2) return { title: "Largest total visibility declines", unit: " pp", rows };
  }
}

export default function AnalystMetrics({ traces }: { traces: Trace[] }) {
  // Multiple calls can represent different dates or locations. Their results remain available in the evidence.
  if (traces.length !== 1) return null;
  const chart = extract(traces[0]);
  if (!chart) return null;
  if (!chart.rows.some((row) => row.value !== 0)) return null;
  const max = chart.unit === "%" ? 100 : Math.max(...chart.rows.map((row) => Math.abs(row.value)));
  return (
    <figure className="analyst-metrics">
      <figcaption>{chart.title}<small>From tool evidence</small></figcaption>
      <ul>
        {chart.rows.map(({ label, value }, index) => (
          <li key={index}>
            <div><span>{label}</span><strong>{value}{chart.unit}</strong></div>
            <span className="analyst-bar" aria-hidden="true"><span data-loss={value < 0 || undefined} data-sponsored={label === "Sponsored" || undefined} style={{ width: `${Math.abs(value) / max * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
