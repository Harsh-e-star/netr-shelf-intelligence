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

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ payload: DashboardSummary["trends"][number] }>; label?: string }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-md border border-[#d1e2d9] bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold text-slate-900">{label}</div>
      <div className="space-y-0.5 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Total:</span>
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

export function ChartsSection({
  data,
  selectedStoreId,
  onSelectStore,
  selectedKeyword,
  onSelectKeyword,
}: ChartsProps) {
  const divergingData = [...data.keywords]
    .filter((k) => k.visibility_change_pp !== null)
    .sort((a, b) => (a.visibility_change_pp ?? 0) - (b.visibility_change_pp ?? 0));

  const storesByCity = data.stores.reduce<Record<string, typeof data.stores>>((acc, s) => {
    (acc[s.city] = acc[s.city] || []).push(s);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* Row 1: Daily Visibility Area + Competitor Share */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Daily Visibility Trend (Organic vs. Sponsored)
              </h2>
              <p className="text-[11px] text-slate-500">
                Rank-weighted first-screen proxy (pos 1–8) · Missing days left as gaps
              </p>
            </div>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 tabular-nums">
              {data.trends.length} days
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8efeb" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} unit="%" width={40} domain={[0, "auto"]} />
                <Tooltip content={<TrendTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="organic_visibility"
                  name="Organic %"
                  stroke="#059669"
                  fill="#d1fae5"
                  fillOpacity={0.45}
                  strokeWidth={2.2}
                  dot={{ r: 2.5, fill: "#059669" }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="sponsored_visibility"
                  name="Sponsored %"
                  stroke="#0f766e"
                  fill="#ccfbf1"
                  fillOpacity={0.35}
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  dot={{ r: 2, fill: "#0f766e" }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="mb-0.5 text-xs font-semibold uppercase tracking-wider text-slate-900">
            Competitor Share Comparison
          </h2>
          <p className="mb-3 text-[11px] text-slate-500">Zero-based organic vs. sponsored %</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.competitors.brands} layout="vertical" margin={{ right: 34 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8efeb" horizontal={false} />
                <XAxis type="number" domain={[0, "auto"]} tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
                <YAxis dataKey="brand" type="category" width={76} tick={{ fontSize: 11, fill: "#334155" }} />
                <Tooltip contentStyle={{ fontSize: "12px", borderRadius: "6px", border: "1px solid #d1e2d9" }} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="organic_visibility" name="Organic %" stackId="a" fill="#059669" isAnimationActive={false} />
                <Bar dataKey="sponsored_visibility" name="Sponsored %" stackId="a" fill="#94a3b8" isAnimationActive={false}>
                  <LabelList
                    dataKey="total_visibility"
                    position="right"
                    formatter={(v: unknown) => `${v}%`}
                    style={{ fontSize: 11, fill: "#334155", fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Diverging Keyword Gains & Losses + Store Visibility Heatmap */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Keyword Visibility Gains &amp; Losses (pp)
              </h2>
              <p className="text-[11px] text-slate-500">
                Second half vs. first half change in percentage points · Click bar to filter
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={divergingData} layout="vertical" margin={{ left: 10, right: 36 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8efeb" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} unit=" pp" />
                <YAxis dataKey="keyword" type="category" width={104} tick={{ fontSize: 11, fill: "#334155" }} />
                <ReferenceLine x={0} stroke="#64748b" strokeWidth={1.2} />
                <Tooltip
                  formatter={(v: unknown) => [`${Number(v) > 0 ? "+" : ""}${v} pp`, "Change"]}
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
                    <Cell
                      key={entry.keyword}
                      fill={(entry.visibility_change_pp ?? 0) < 0 ? "#dc2626" : "#059669"}
                    />
                  ))}
                  <LabelList
                    dataKey="visibility_change_pp"
                    position="right"
                    formatter={(v: unknown) => `${Number(v) > 0 ? "+" : ""}${v}`}
                    style={{ fontSize: 10, fill: "#334155" }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Store-Level Visibility Heatmap
              </h2>
              <p className="text-[11px] text-slate-500">
                Click any dark store to filter · Unmeasured cells shown distinctly
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
              <span className="rounded bg-red-50 px-1.5 py-0.5 text-red-800 border border-red-200">&lt;12%</span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-950 border border-emerald-200">20–26%</span>
              <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-white">≥32%</span>
            </div>
          </div>

          <div className="space-y-3">
            {Object.entries(storesByCity).map(([cityName, cityStores]) => (
              <div key={cityName}>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-600">{cityName}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {cityStores.map((st) => {
                    const active = selectedStoreId === st.store_id;
                    return (
                      <button
                        key={st.store_id}
                        onClick={() => onSelectStore(active ? "" : st.store_id)}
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
    </div>
  );
}
