import { useState } from "react";
import { Download, Maximize2, X } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardSummary } from "../types/dashboard";

interface ChartsProps {
  data: DashboardSummary;
  selectedStoreId: string;
  onSelectStore: (id: string) => void;
  selectedKeyword: string;
  onSelectKeyword: (kw: string) => void;
}

function TrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: DashboardSummary["trends"][number] }>;
  label?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-md border border-[#d1e2d9] bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold text-slate-900">{label}</div>
      <div className="space-y-0.5 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Total:</span>
          <span className="font-semibold text-[#064e3b]">
            {row.total_visibility !== null ? `${row.total_visibility}%` : "Unmeasured"}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-emerald-700">Organic:</span>
          <span className="font-medium">
            {row.organic_visibility !== null ? `${row.organic_visibility}%` : "Unmeasured"}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-teal-800">Sponsored:</span>
          <span className="font-medium">
            {row.sponsored_visibility !== null ? `${row.sponsored_visibility}%` : "Unmeasured"}
          </span>
        </div>
        <div className="flex justify-between gap-4 border-t border-slate-100 pt-1 text-[11px] text-slate-500">
          <span>Coverage:</span>
          <span>{row.unweighted_coverage_pct}%</span>
        </div>
      </div>
    </div>
  );
}

function heatColor(vis: number | null): string {
  if (vis === null) return "bg-slate-100 text-slate-500 border-slate-200";
  if (vis >= 32) return "bg-emerald-700 text-white border-emerald-800";
  if (vis >= 26) return "bg-emerald-600 text-white border-emerald-700";
  if (vis >= 20) return "bg-emerald-100 text-emerald-950 border-emerald-200";
  if (vis >= 12) return "bg-amber-50 text-amber-900 border-amber-200";
  return "bg-red-50 text-red-800 border-red-200";
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null>>) {
  const csv = [
    headers.join(","),
    ...rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ChartsSection({
  data,
  selectedStoreId,
  onSelectStore,
  selectedKeyword,
  onSelectKeyword,
}: ChartsProps) {
  const [showTotal, setShowTotal] = useState(true);
  const [showOrganic, setShowOrganic] = useState(true);
  const [showSponsored, setShowSponsored] = useState(true);
  const [expandedChart, setExpandedChart] = useState<"trend" | "competitors" | "diverging" | null>(null);

  const divergingData = [...data.keywords]
    .filter((k) => k.visibility_change_pp !== null)
    .sort((a, b) => (a.visibility_change_pp ?? 0) - (b.visibility_change_pp ?? 0));

  const storesByCity = data.stores.reduce<Record<string, typeof data.stores>>((acc, s) => {
    (acc[s.city] = acc[s.city] || []).push(s);
    return acc;
  }, {});

  const renderTrendChart = (heightClass: string) => (
    <div className={`w-full ${heightClass}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data.trends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8efeb" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickFormatter={(v) => String(v).slice(5)}
            minTickGap={16}
          />
          <YAxis tick={{ fontSize: 11, fill: "#64748b" }} unit="%" width={42} domain={[0, "auto"]} />
          <Tooltip content={<TrendTooltip />} cursor={{ stroke: "#059669", strokeWidth: 1, strokeDasharray: "3 3" }} />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          {showTotal && (
            <Area
              type="linear"
              dataKey="total_visibility"
              name="Total %"
              stroke="#064e3b"
              fill="#ecfdf5"
              fillOpacity={0.35}
              strokeWidth={2}
              dot={{ r: 2.5, fill: "#064e3b" }}
              connectNulls={false}
              isAnimationActive={false}
            />
          )}
          {showOrganic && (
            <Area
              type="linear"
              dataKey="organic_visibility"
              name="Organic %"
              stroke="#059669"
              fill="#d1fae5"
              fillOpacity={0.45}
              strokeWidth={2}
              dot={{ r: 2.2, fill: "#059669" }}
              connectNulls={false}
              isAnimationActive={false}
            />
          )}
          {showSponsored && (
            <Area
              type="linear"
              dataKey="sponsored_visibility"
              name="Sponsored %"
              stroke="#0f766e"
              fill="#ccfbf1"
              fillOpacity={0.3}
              strokeDasharray="4 4"
              strokeWidth={1.8}
              dot={{ r: 2, fill: "#0f766e" }}
              connectNulls={false}
              isAnimationActive={false}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  const renderCompetitorChart = (heightClass: string) => (
    <div className={`w-full ${heightClass}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.competitors.brands} layout="vertical" margin={{ top: 4, right: 42, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8efeb" horizontal={false} />
          <XAxis type="number" domain={[0, "auto"]} tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
          <YAxis dataKey="brand" type="category" width={78} tick={{ fontSize: 11, fill: "#334155" }} />
          <Tooltip contentStyle={{ fontSize: "12px", borderRadius: "6px", border: "1px solid #d1e2d9" }} />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="organic_visibility" name="Organic %" stackId="a" fill="#059669" isAnimationActive={false} />
          <Bar dataKey="sponsored_visibility" name="Sponsored %" stackId="a" fill="#94a3b8" isAnimationActive={false}>
            <LabelList
              dataKey="total_visibility"
              position="right"
              formatter={(v: unknown) => `${v}%`}
              style={{ fontSize: 11, fill: "#1e293b", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  const renderDivergingChart = (heightClass: string) => (
    <div className={`w-full ${heightClass}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={divergingData} layout="vertical" margin={{ top: 4, left: 6, right: 40, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8efeb" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} unit=" pp" />
          <YAxis dataKey="keyword" type="category" width={104} tick={{ fontSize: 11, fill: "#334155" }} />
          <ReferenceLine x={0} stroke="#64748b" strokeWidth={1.2} />
          <Tooltip
            formatter={(v: unknown) => [`${Number(v) > 0 ? "+" : ""}${v} pp`, "WoW Change"]}
            contentStyle={{ fontSize: "12px", borderRadius: "6px", border: "1px solid #d1e2d9" }}
          />
          <Bar
            dataKey="visibility_change_pp"
            name="Change (pp)"
            isAnimationActive={false}
            onClick={(entry) => {
              const kw = entry?.keyword;
              if (kw) onSelectKeyword(selectedKeyword === kw ? "" : kw);
            }}
            className="cursor-pointer"
          >
            {divergingData.map((entry) => (
              <Cell key={entry.keyword} fill={(entry.visibility_change_pp ?? 0) < 0 ? "#dc2626" : "#059669"} />
            ))}
            <LabelList
              dataKey="visibility_change_pp"
              position="right"
              formatter={(v: unknown) => `${Number(v) > 0 ? "+" : ""}${v}`}
              style={{ fontSize: 10, fill: "#334155", fontWeight: 500 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Row 1: 60:40 Desktop Grid (340px chart height) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-3">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Daily Visibility Trend
              </h2>
              <p className="text-[11px] text-slate-500">
                Linear unsmoothed proxy (pos 1–8) · Missing days preserved as gaps
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: "Total", active: showTotal, toggle: () => setShowTotal((v) => !v), dot: "bg-[#064e3b]" },
                { label: "Organic", active: showOrganic, toggle: () => setShowOrganic((v) => !v), dot: "bg-[#059669]" },
                { label: "Sponsored", active: showSponsored, toggle: () => setShowSponsored((v) => !v), dot: "bg-[#0f766e]" },
              ].map((s) => (
                <button
                  key={s.label}
                  onClick={s.toggle}
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    s.active
                      ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                      : "border-slate-200 bg-white text-slate-400"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${s.active ? s.dot : "bg-slate-300"}`} />
                  {s.label}
                </button>
              ))}
              <button
                onClick={() =>
                  downloadCsv(
                    "daily_visibility_trend.csv",
                    ["day", "total_visibility", "organic_visibility", "sponsored_visibility", "coverage_pct"],
                    data.trends.map((t) => [t.day, t.total_visibility, t.organic_visibility, t.sponsored_visibility, t.unweighted_coverage_pct])
                  )
                }
                title="Export trend CSV"
                aria-label="Export trend CSV"
                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setExpandedChart("trend")}
                title="Expand chart"
                aria-label="Expand trend chart"
                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {renderTrendChart("h-[340px]")}
        </div>

        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-2">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Competitor Share Comparison
              </h2>
              <p className="text-[11px] text-slate-500">Zero-based organic vs. sponsored %</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  downloadCsv(
                    "competitor_visibility.csv",
                    ["brand", "organic_visibility", "sponsored_visibility", "total_visibility"],
                    data.competitors.brands.map((b) => [b.brand, b.organic_visibility, b.sponsored_visibility, b.total_visibility])
                  )
                }
                title="Export competitors CSV"
                aria-label="Export competitors CSV"
                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setExpandedChart("competitors")}
                title="Expand chart"
                aria-label="Expand competitor chart"
                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {renderCompetitorChart("h-[340px]")}
        </div>
      </div>

      {/* Row 2: Diverging Keyword Chart + Store Visibility Heatmap */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-6">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Keyword Visibility Gains &amp; Losses (pp)
              </h2>
              <p className="text-[11px] text-slate-500">
                Period delta in percentage points · Click bar to filter
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  downloadCsv(
                    "keyword_gains_losses.csv",
                    ["keyword", "monthly_searches", "organic_visibility", "sponsored_visibility", "total_visibility", "change_pp", "top_competitor"],
                    divergingData.map((k) => [k.keyword, k.monthly_searches, k.organic_visibility, k.sponsored_visibility, k.total_visibility, k.visibility_change_pp, k.top_competitor])
                  )
                }
                title="Export keyword CSV"
                aria-label="Export keyword CSV"
                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setExpandedChart("diverging")}
                title="Expand chart"
                aria-label="Expand diverging chart"
                className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {renderDivergingChart("h-[340px]")}
        </div>

        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Store-Level Visibility Heatmap
              </h2>
              <p className="text-[11px] text-slate-500">
                Grouped by city · Hover for breakdown · Click store to filter
              </p>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              <span className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-red-800">&lt;12%</span>
              <span className="rounded border border-emerald-200 bg-emerald-100 px-1.5 py-0.5 text-emerald-950">20–26%</span>
              <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-white">≥32%</span>
            </div>
          </div>

          <div className="space-y-3">
            {Object.entries(storesByCity).map(([cityName, cityStores]) => (
              <div key={cityName}>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-700">{cityName}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {cityStores.map((st) => {
                    const active = selectedStoreId === st.store_id;
                    return (
                      <button
                        key={st.store_id}
                        onClick={() => onSelectStore(active ? "" : st.store_id)}
                        title={`${st.store_id} ${st.name} (${st.city}) — Total: ${st.total_visibility ?? "Unmeasured"}%, Organic: ${st.organic_visibility ?? "—"}%, Sponsored: ${st.sponsored_visibility ?? "—"}%, Obs: ${st.observations}`}
                        className={`rounded-md border p-2 text-left text-xs transition-all ${heatColor(
                          st.total_visibility
                        )} ${active ? "ring-2 ring-[#064e3b] ring-offset-1" : "hover:opacity-90"}`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>{st.store_id}</span>
                          <span className="tabular-nums">
                            {st.total_visibility !== null ? `${st.total_visibility}%` : "Unmeasured"}
                          </span>
                        </div>
                        <div className="truncate text-[11px] opacity-90">{st.name}</div>
                        <div className="mt-0.5 text-[10px] opacity-80 tabular-nums">
                          Org {st.organic_visibility ?? "—"}% · Ad {st.sponsored_visibility ?? "—"}%
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Expansion Modal */}
      {expandedChart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-5xl rounded-lg border border-[#d1e2d9] bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-semibold text-slate-900">
                {expandedChart === "trend"
                  ? "Daily Visibility Trend (Expanded)"
                  : expandedChart === "competitors"
                    ? "Competitor Share Comparison (Expanded)"
                    : "Keyword Visibility Gains & Losses (Expanded)"}
              </h3>
              <button
                onClick={() => setExpandedChart(null)}
                aria-label="Close expanded chart"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {expandedChart === "trend" && renderTrendChart("h-[460px]")}
            {expandedChart === "competitors" && renderCompetitorChart("h-[460px]")}
            {expandedChart === "diverging" && renderDivergingChart("h-[460px]")}
          </div>
        </div>
      )}
    </div>
  );
}
