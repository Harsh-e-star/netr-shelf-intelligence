import { useEffect, useRef, useState } from "react";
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
  ReferenceDot,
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

const COLOR_TOTAL = "#064E3B";
const COLOR_ORGANIC = "#059669";
const COLOR_SPONSORED = "#6D59A8";
const COLOR_LOSS = "#DC2626";

const HEAT_BANDS = [
  { label: "<12%", cls: "border-red-200 bg-red-50 text-[#991B1B]" },
  { label: "12–20%", cls: "border-amber-200 bg-amber-50 text-[#78350F]" },
  { label: "20–26%", cls: "border-emerald-200 bg-emerald-100 text-[#064E3B]" },
  { label: "26–32%", cls: "border-emerald-400 bg-emerald-300 text-[#064E3B]" },
  { label: "≥32%", cls: "border-emerald-800 bg-emerald-700 text-white" },
  { label: "Unmeasured", cls: "border-dashed border-slate-300 bg-[#F5F8F7] text-[#334155]" },
] as const;

function heatColor(vis: number | null): string {
  if (vis === null) return HEAT_BANDS[5].cls;
  if (vis >= 32) return HEAT_BANDS[4].cls;
  if (vis >= 26) return HEAT_BANDS[3].cls;
  if (vis >= 20) return HEAT_BANDS[2].cls;
  if (vis >= 12) return HEAT_BANDS[1].cls;
  return HEAT_BANDS[0].cls;
}

function visibilityLabel(value: number | null) {
  return value == null ? "Unmeasured" : `${value.toFixed(2)}%`;
}

function TrendTooltip({
  active,
  payload,
  label,
  latestDay,
  latestDelta,
}: {
  active?: boolean;
  payload?: Array<{ payload: DashboardSummary["trends"][number] }>;
  label?: string;
  latestDay?: string | null;
  latestDelta?: number | null;
}) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  const isLatest = Boolean(latestDay && row.day === latestDay);
  return (
    <div className="rounded-lg border border-[#E2E8E5] bg-white px-3 py-2.5 text-xs shadow-md">
      <div className="mb-1.5 flex items-center justify-between gap-3 font-semibold text-[#0F172A]">
        <span>{label}</span>
        {isLatest && (
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#064E3B]">
            Latest
          </span>
        )}
      </div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#475569]">Total visibility</span>
          <span className="font-semibold text-[#064E3B]">
            {visibilityLabel(row.total_visibility)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="font-medium text-[#047857]">Organic</span>
          <span className="font-medium text-[#0F172A]">
            {visibilityLabel(row.organic_visibility)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="font-medium text-[#5B4694]">Sponsored</span>
          <span className="font-medium text-[#0F172A]">
            {visibilityLabel(row.sponsored_visibility)}
          </span>
        </div>
        {isLatest && latestDelta != null && (
          <div className="flex justify-between gap-4 border-t border-[#E2E8E5] pt-1 text-[11px]">
            <span className="text-[#475569]">1d matched change</span>
            <span className={`font-semibold ${latestDelta < 0 ? "text-[#B91C1C]" : "text-[#064E3B]"}`}>
              {latestDelta > 0 ? "+" : ""}
              {latestDelta.toFixed(2)} pp
            </span>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t border-[#E2E8E5] pt-1 text-[11px] text-[#475569]">
          <span>First-screen coverage</span>
          <span className="font-medium text-[#0F172A]">{row.unweighted_coverage_pct}%</span>
        </div>
      </div>
    </div>
  );
}

function BrandTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: DashboardSummary["competitors"]["brands"][number] }>;
}) {
  if (!active || !payload || !payload.length) return null;
  const b = payload[0].payload;
  const paidPct = b.total_visibility > 0 ? ((b.sponsored_visibility / b.total_visibility) * 100).toFixed(1) : "0.0";
  return (
    <div className="rounded-lg border border-[#E2E8E5] bg-white px-3 py-2.5 text-xs shadow-md">
      <div className="mb-1.5 flex items-center justify-between gap-3 font-semibold text-[#0F172A]">
        <span>{b.brand}</span>
        {b.brand === "Peakfuel" && (
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#064E3B]">
            Your brand
          </span>
        )}
      </div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#475569]">Total share</span>
          <span className="font-semibold text-[#064E3B]">{b.total_visibility.toFixed(2)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="font-medium text-[#047857]">Organic</span>
          <span className="font-medium text-[#0F172A]">{b.organic_visibility.toFixed(2)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="font-medium text-[#5B4694]">Sponsored</span>
          <span className="font-medium text-[#0F172A]">{b.sponsored_visibility.toFixed(2)}%</span>
        </div>
        <div className="flex justify-between gap-4 border-t border-[#E2E8E5] pt-1 text-[11px] text-[#475569]">
          <span>Ad dependency</span>
          <span className="font-medium text-[#0F172A]">{paidPct}%</span>
        </div>
      </div>
    </div>
  );
}

function BrandYAxisTick({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
}) {
  const brand = payload?.value ?? "";
  const isTarget = brand === "Peakfuel";
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={-6}
        y={0}
        dy={4}
        textAnchor="end"
        fill={isTarget ? "#064E3B" : "#334155"}
        fontSize={11.5}
        fontWeight={isTarget ? 700 : 500}
      >
        {isTarget ? `● ${brand}` : brand}
      </text>
    </g>
  );
}

function DivergingValueLabel(props: {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  value?: number | string;
}) {
  const rawVal = Number(props.value);
  if (!Number.isFinite(rawVal)) return null;
  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const w = Number(props.width ?? 0);
  const h = Number(props.height ?? 0);

  const leftEdge = Math.min(x, x + w);
  const rightEdge = Math.max(x, x + w);
  const midY = y + h / 2 + 3.5;

  const isNeg = rawVal < 0;
  const textX = isNeg ? leftEdge - 5 : rightEdge + 5;
  const anchor = isNeg ? "end" : "start";
  const fill = isNeg ? "#991B1B" : rawVal > 0 ? "#064E3B" : "#475569";
  const label = rawVal === 0 ? "0 pp" : `${rawVal > 0 ? "+" : ""}${rawVal.toFixed(2)} pp`;

  return (
    <text x={textX} y={midY} textAnchor={anchor} fill={fill} fontSize={10.5} fontWeight={600}>
      {label}
    </text>
  );
}

function ChartDataTable({ title, headers, rows }: {
  title: string;
  headers: string[];
  rows: string[][];
}) {
  return (
    <div role="region" aria-label={title} tabIndex={0} className="max-h-64 overflow-auto rounded-md border border-[#E2E8E5]">
      <table className="w-full text-left text-xs">
        <caption className="px-3 py-2 text-left font-semibold">{title}</caption>
        <thead className="bg-[#F5F8F7] text-slate-600">
          <tr>{headers.map((header, i) => <th key={header} scope="col" className={i ? "px-3 py-2 text-right" : "px-3 py-2"}>{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label} className="border-t border-[#E2E8E5]">
              <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium">{label}</th>
              {values.map((value, i) => <td key={i} className="px-3 py-2 text-right tabular-nums">{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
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
  const [inspectedStoreId, setInspectedStoreId] = useState<string>("");

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const panel = dialog.current;
    if (expandedChart && panel && !panel.open) panel.showModal();
    if (!expandedChart && panel?.open) panel.close();
  }, [expandedChart]);

  const divergingData = [...data.keywords]
    .filter((k) => k.visibility_change_pp !== null)
    .sort((a, b) => (a.visibility_change_pp ?? 0) - (b.visibility_change_pp ?? 0));

  const storesByCity = data.stores.reduce<Record<string, typeof data.stores>>((acc, s) => {
    (acc[s.city] = acc[s.city] || []).push(s);
    return acc;
  }, {});

  const latestDay = data.briefing.latest_measured_day;
  const peakfuelBrand = data.competitors.brands.find((b) => b.brand === "Peakfuel");
  const inspectedStore =
    data.stores.find((s) => s.store_id === (inspectedStoreId || selectedStoreId)) ?? null;

  const renderTrendChart = (heightClass: string) =>
    !data.trends.some(
      (row) =>
        (showTotal && row.total_visibility != null) ||
        (showOrganic && row.organic_visibility != null) ||
        (showSponsored && row.sponsored_visibility != null)
    ) ? (
      <p className="empty chart-empty">No measured observations for the selected series.</p>
    ) : (
      <div className={`w-full ${heightClass}`} role="group" aria-label="Daily first-screen visibility trend chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart accessibilityLayer data={data.trends} margin={{ top: 10, right: 20, left: 0, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 11, fill: "#475569" }}
              tickFormatter={(v) => String(v).slice(5)}
              minTickGap={16}
            />
            <YAxis tick={{ fontSize: 11, fill: "#475569" }} unit="%" width={42} domain={[0, "auto"]} />
            <Tooltip
              content={
                <TrendTooltip
                  latestDay={latestDay?.day}
                  latestDelta={latestDay?.comparison?.total_delta_pp}
                />
              }
              cursor={{ stroke: COLOR_ORGANIC, strokeWidth: 1, strokeDasharray: "3 3" }}
            />
            <Legend height={26} iconSize={9} wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
            {latestDay && (
              <ReferenceLine
                x={latestDay.day}
                stroke={COLOR_TOTAL}
                strokeDasharray="3 3"
                strokeOpacity={0.6}
              />
            )}
            {showTotal && (
              <Area
                type="linear"
                dataKey="total_visibility"
                name="Total %"
                stroke={COLOR_TOTAL}
                fill="#E6F4EE"
                fillOpacity={0.38}
                strokeWidth={2}
                dot={{ r: 2.5, fill: COLOR_TOTAL }}
                connectNulls={false}
                isAnimationActive={false}
              />
            )}
            {showOrganic && (
              <Area
                type="linear"
                dataKey="organic_visibility"
                name="Organic %"
                stroke={COLOR_ORGANIC}
                fill="#D1FAE5"
                fillOpacity={0.42}
                strokeWidth={2}
                dot={{ r: 2.2, fill: COLOR_ORGANIC }}
                connectNulls={false}
                isAnimationActive={false}
              />
            )}
            {showSponsored && (
              <Area
                type="linear"
                dataKey="sponsored_visibility"
                name="Sponsored %"
                stroke={COLOR_SPONSORED}
                fill="#EDE9FE"
                fillOpacity={0.35}
                strokeDasharray="4 4"
                strokeWidth={1.8}
                dot={{ r: 2.2, fill: COLOR_SPONSORED }}
                connectNulls={false}
                isAnimationActive={false}
              />
            )}
            {showTotal && latestDay && (
              <ReferenceDot
                x={latestDay.day}
                y={latestDay.total_visibility}
                r={4}
                fill={COLOR_TOTAL}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );

  const renderCompetitorChart = (heightClass: string) =>
    data.competitors.brands.length === 0 ? (
      <p className="empty chart-empty">No brand visibility measured in this window.</p>
    ) : (
      <div className={`w-full ${heightClass}`} role="group" aria-label="Brand organic and sponsored share comparison chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer
            data={data.competitors.brands}
            layout="vertical"
            margin={{ top: 8, right: 56, left: 6, bottom: 2 }}
            barCategoryGap="24%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" horizontal={false} />
            <XAxis type="number" domain={[0, "auto"]} tick={{ fontSize: 11, fill: "#475569" }} unit="%" />
            <YAxis dataKey="brand" type="category" width={88} tick={<BrandYAxisTick />} />
            <Tooltip content={<BrandTooltip />} cursor={{ fill: "#F5F8F7" }} />
            <Legend height={26} iconSize={9} wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
            <Bar dataKey="organic_visibility" name="Organic %" stackId="a" fill={COLOR_ORGANIC} barSize={22} isAnimationActive={false}>
              {data.competitors.brands.map((b) => (
                <Cell key={`org-${b.brand}`} fill={COLOR_ORGANIC} fillOpacity={b.brand === "Peakfuel" ? 1 : 0.85} />
              ))}
            </Bar>
            <Bar dataKey="sponsored_visibility" name="Sponsored %" stackId="a" fill={COLOR_SPONSORED} barSize={22} isAnimationActive={false}>
              {data.competitors.brands.map((b) => (
                <Cell key={`spon-${b.brand}`} fill={COLOR_SPONSORED} fillOpacity={b.brand === "Peakfuel" ? 1 : 0.88} />
              ))}
              <LabelList
                dataKey="total_visibility"
                position="right"
                formatter={(v: unknown) => `${Number(v).toFixed(2)}%`}
                style={{ fontSize: 11, fill: "#0F172A", fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );

  const divergingHeightPx = Math.max(180, divergingData.length * 29 + 46);

  const renderDivergingChart = () =>
    divergingData.length === 0 ? (
      <p className="empty chart-empty">No matched window movement to compare.</p>
    ) : (
      <div
        className="w-full"
        style={{ height: `${divergingHeightPx}px` }}
        role="group"
        aria-label="Keyword visibility gains and losses chart"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer
            data={divergingData}
            layout="vertical"
            margin={{ top: 6, left: 6, right: 16, bottom: 2 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E5" horizontal={false} />
            <XAxis
              type="number"
              domain={[
                (min: number) => Math.min(Math.floor(min * 1.28) - 1, -1),
                (max: number) => Math.max(Math.ceil(max * 1.4) + 1, 1),
              ]}
              tick={{ fontSize: 11, fill: "#475569" }}
              unit=" pp"
            />
            <YAxis
              dataKey="keyword"
              type="category"
              interval={0}
              width={126}
              tick={{ fontSize: 11.5, fill: "#334155" }}
            />
            <ReferenceLine x={0} stroke="#475569" strokeWidth={1.25} />
            <Tooltip
              formatter={(v: unknown) => [`${Number(v) > 0 ? "+" : ""}${Number(v).toFixed(2)} pp`, "Window change"]}
              contentStyle={{ fontSize: "12px", borderRadius: "8px", border: "1px solid #E2E8E5" }}
              cursor={{ fill: "#F5F8F7" }}
            />
            <Bar
              dataKey="visibility_change_pp"
              name="Change (pp)"
              isAnimationActive={false}
              barSize={18}
              onClick={(entry) => {
                const kw = entry?.keyword;
                if (kw) onSelectKeyword(selectedKeyword === kw ? "" : kw);
              }}
              className="cursor-pointer"
            >
              {divergingData.map((entry) => {
                const isLoss = (entry.visibility_change_pp ?? 0) < 0;
                const isActive = !selectedKeyword || selectedKeyword === entry.keyword;
                return (
                  <Cell
                    key={entry.keyword}
                    fill={isLoss ? COLOR_LOSS : COLOR_ORGANIC}
                    fillOpacity={isActive ? 1 : 0.35}
                  />
                );
              })}
              <LabelList dataKey="visibility_change_pp" content={<DivergingValueLabel />} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* Row 1: Strict 60:40 Side-by-Side Desktop Grid (360-420px equal height cards) */}
      <div className="primary-charts">
        <div className="flex min-w-0 flex-col justify-between rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <div className="mb-1.5 flex min-h-[42px] flex-wrap items-center justify-between gap-1.5 xl:flex-nowrap">
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
                  Daily Visibility Trend
                </h2>
                <p className="text-[11px] text-[#475569]">
                  Pos 1–8 weighted · Dashed = latest day
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                {[
                  { label: "Total", active: showTotal, toggle: () => setShowTotal((v) => !v), dot: "bg-[#064E3B]" },
                  { label: "Organic", active: showOrganic, toggle: () => setShowOrganic((v) => !v), dot: "bg-[#059669]" },
                  { label: "Sponsored", active: showSponsored, toggle: () => setShowSponsored((v) => !v), dot: "bg-[#6D59A8]" },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={s.toggle}
                    aria-pressed={s.active}
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
                      s.active
                        ? "border-emerald-300 bg-emerald-50 text-[#064E3B]"
                        : "border-[#E2E8E5] bg-white text-[#475569] hover:bg-[#F5F8F7]"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${s.active ? s.dot : "bg-slate-300"}`} aria-hidden="true" />
                    {s.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      "daily_visibility_trend.csv",
                      ["day", "total_visibility", "organic_visibility", "sponsored_visibility", "coverage_pct"],
                      data.trends.map((t) => [
                        t.day,
                        t.total_visibility,
                        t.organic_visibility,
                        t.sponsored_visibility,
                        t.unweighted_coverage_pct,
                      ])
                    )
                  }
                  title="Export trend CSV"
                  aria-label="Export trend CSV"
                  className="rounded-md border border-[#E2E8E5] p-1.5 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedChart("trend")}
                  title="Expand chart"
                  aria-label="Expand trend chart"
                  className="rounded-md border border-[#E2E8E5] p-1.5 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mb-2 flex min-h-[24px] items-center justify-between text-[11px] text-[#475569] tabular-nums">
              {latestDay ? (
                <span>
                  Latest ({latestDay.day}):{" "}
                  <strong className="font-semibold text-[#064E3B]">
                    {latestDay.total_visibility.toFixed(2)}%
                  </strong>
                  {latestDay.comparison
                    ? ` · ${latestDay.comparison.total_delta_pp > 0 ? "+" : ""}${latestDay.comparison.total_delta_pp.toFixed(2)} pp vs ${latestDay.previous_day.slice(5)}`
                    : ""}
                </span>
              ) : (
                <span>No measured day in selected filter window</span>
              )}
              <span>Zero baseline · Gaps uninterpolated</span>
            </div>
          </div>
          {renderTrendChart("h-[280px] lg:h-[296px]")}
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <div className="mb-1.5 flex min-h-[42px] items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
                  Brand Share Comparison
                </h2>
                <p className="text-[11.5px] text-[#475569]">
                  Organic vs. sponsored share · Positions 1–8
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      "competitor_visibility.csv",
                      ["brand", "organic_visibility", "sponsored_visibility", "total_visibility"],
                      data.competitors.brands.map((b) => [
                        b.brand,
                        b.organic_visibility,
                        b.sponsored_visibility,
                        b.total_visibility,
                      ])
                    )
                  }
                  title="Export competitors CSV"
                  aria-label="Export competitors CSV"
                  className="rounded-md border border-[#E2E8E5] p-1.5 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedChart("competitors")}
                  title="Expand chart"
                  aria-label="Expand competitor chart"
                  className="rounded-md border border-[#E2E8E5] p-1.5 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mb-2 flex min-h-[24px] items-center justify-between text-[11px] text-[#475569] tabular-nums">
              {peakfuelBrand ? (
                <span>
                  <strong className="font-semibold text-[#064E3B]">● Peakfuel</strong>:{" "}
                  {peakfuelBrand.total_visibility.toFixed(2)}% ({peakfuelBrand.organic_visibility.toFixed(2)}% org ·{" "}
                  {peakfuelBrand.sponsored_visibility.toFixed(2)}% spon)
                </span>
              ) : (
                <span>Ranked by total first-screen share</span>
              )}
              <span>{data.competitors.brands.length} brands</span>
            </div>
          </div>
          {renderCompetitorChart("h-[280px] lg:h-[296px]")}
        </div>
      </div>

      {/* Row 2: Diverging Keyword Gains & Losses + Store-Level Visibility Heatmap */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="min-w-0 rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-6">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
                Keyword Visibility Gains &amp; Losses (pp)
              </h2>
              <p className="text-[11.5px] text-[#475569]">
                Window change (second half vs. first half) · Click bar to filter
                {selectedKeyword && (
                  <>
                    {" · "}
                    <button
                      type="button"
                      onClick={() => onSelectKeyword("")}
                      className="font-semibold text-[#064E3B] underline underline-offset-2"
                    >
                      Clear {selectedKeyword}
                    </button>
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "keyword_gains_losses.csv",
                    [
                      "keyword",
                      "monthly_searches",
                      "organic_visibility",
                      "sponsored_visibility",
                      "total_visibility",
                      "change_pp",
                      "top_competitor",
                    ],
                    divergingData.map((k) => [
                      k.keyword,
                      k.monthly_searches,
                      k.organic_visibility,
                      k.sponsored_visibility,
                      k.total_visibility,
                      k.visibility_change_pp,
                      k.top_competitor,
                    ])
                  )
                }
                title="Export keyword CSV"
                aria-label="Export keyword CSV"
                className="rounded-md border border-[#E2E8E5] p-1.5 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setExpandedChart("diverging")}
                title="Expand chart"
                aria-label="Expand diverging chart"
                className="rounded-md border border-[#E2E8E5] p-1.5 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          {renderDivergingChart()}
        </div>

        <div className="min-w-0 rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
                Store-Level Visibility Heatmap
              </h2>
              <p className="text-[11.5px] text-[#475569]">
                Grouped by city · Focus or hover for coverage details · Click to filter
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[10px]" aria-label="Heatmap visibility thresholds">
              {HEAT_BANDS.map((band) => (
                <span key={band.label} className={`rounded border px-1.5 py-0.5 font-medium ${band.cls}`}>
                  {band.label}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {Object.entries(storesByCity).map(([cityName, cityStores]) => (
              <div key={cityName}>
                <div className="mb-1.5 text-[11.5px] font-semibold text-[#0F172A]">{cityName}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {cityStores.map((st) => {
                    const active = selectedStoreId === st.store_id;
                    const detailLabel =
                      st.total_visibility !== null
                        ? `${st.store_id} ${st.name}, ${st.city}: Total ${st.total_visibility.toFixed(2)}%, Organic ${st.organic_visibility}%, Sponsored ${st.sponsored_visibility}%, ${st.observations} measured cells`
                        : `${st.store_id} ${st.name}, ${st.city}: Unmeasured, 0 measured cells`;
                    return (
                      <button
                        key={st.store_id}
                        type="button"
                        onClick={() => onSelectStore(active ? "" : st.store_id)}
                        onMouseEnter={() => setInspectedStoreId(st.store_id)}
                        onMouseLeave={() => setInspectedStoreId("")}
                        onFocus={() => setInspectedStoreId(st.store_id)}
                        onBlur={() => setInspectedStoreId("")}
                        aria-pressed={active}
                        title={detailLabel}
                        className={`rounded-md border p-2 text-left text-xs transition-all ${heatColor(
                          st.total_visibility
                        )} ${active ? "ring-2 ring-[#064E3B] ring-offset-1" : "hover:brightness-95"}`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>{st.store_id}</span>
                          <span className="tabular-nums">
                            {st.total_visibility !== null ? `${st.total_visibility.toFixed(2)}%` : "Unmeasured"}
                          </span>
                        </div>
                        <div className="truncate text-[11px] font-medium">{st.name}</div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] opacity-90 tabular-nums">
                          {st.total_visibility !== null ? (
                            <>
                              <span>
                                Org {st.organic_visibility}% · Ad {st.sponsored_visibility}%
                              </span>
                              <span className="shrink-0 whitespace-nowrap font-medium">{st.observations} obs</span>
                            </>
                          ) : (
                            <span>No measured cells</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div
            aria-live="polite"
            className="mt-3 rounded-md border border-[#E2E8E5] bg-[#F5F8F7] px-2.5 py-1.5 text-[11px] text-[#475569] tabular-nums"
          >
            {inspectedStore ? (
              inspectedStore.total_visibility !== null ? (
                <span>
                  <strong className="font-semibold text-[#0F172A]">
                    {inspectedStore.store_id} · {inspectedStore.name} ({inspectedStore.city})
                  </strong>{" "}
                  — Total {inspectedStore.total_visibility.toFixed(2)}% (Organic{" "}
                  {inspectedStore.organic_visibility}% · Sponsored {inspectedStore.sponsored_visibility}%) across{" "}
                  {inspectedStore.observations} measured cells
                </span>
              ) : (
                <span>
                  <strong className="font-semibold text-[#0F172A]">
                    {inspectedStore.store_id} · {inspectedStore.name} ({inspectedStore.city})
                  </strong>{" "}
                  — Unmeasured in the selected slice (0 measured observations; distinct from 0% visibility)
                </span>
              )
            ) : (
              <span>Select or focus any store tile to inspect its organic/sponsored split and coverage.</span>
            )}
          </div>
        </div>
      </div>

      <details className="rounded-lg border border-[#E2E8E5] bg-white px-4 py-3 text-xs">
        <summary className="font-semibold text-[#064E3B]">View chart data</summary>
        <div className="mt-3 grid gap-3 xl:grid-cols-3">
          <ChartDataTable
            title="Daily visibility"
            headers={["Date", "Total", "Organic", "Sponsored"]}
            rows={data.trends.map((row) => [row.day, visibilityLabel(row.total_visibility), visibilityLabel(row.organic_visibility), visibilityLabel(row.sponsored_visibility)])}
          />
          <ChartDataTable
            title="Brand visibility"
            headers={["Brand", "Total", "Organic", "Sponsored"]}
            rows={data.competitors.brands.map((row) => [row.brand, visibilityLabel(row.total_visibility), visibilityLabel(row.organic_visibility), visibilityLabel(row.sponsored_visibility)])}
          />
          <ChartDataTable
            title="Keyword gains and losses"
            headers={["Keyword", "Change"]}
            rows={divergingData.flatMap(({ keyword, visibility_change_pp: delta }) => delta == null ? [] : [[keyword, `${delta > 0 ? "+" : ""}${delta.toFixed(2)} pp`]])}
          />
        </div>
      </details>

      <dialog
        ref={dialog}
        className="expanded-chart"
        aria-labelledby="expanded-chart-title"
        onCancel={(event) => {
          event.preventDefault();
          setExpandedChart(null);
        }}
      >
        {expandedChart && (
          <>
            <header className="mb-3 flex items-center justify-between border-b border-[#E2E8E5] pb-2.5">
              <h3 id="expanded-chart-title" className="text-base font-semibold text-[#0F172A]">
                {expandedChart === "trend"
                  ? "Daily Visibility Trend"
                  : expandedChart === "competitors"
                    ? "Brand Share Comparison"
                    : "Keyword Visibility Gains & Losses"}
              </h3>
              <button
                type="button"
                onClick={() => setExpandedChart(null)}
                aria-label="Close expanded chart"
                className="secondary-control"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            {expandedChart === "trend" && renderTrendChart("h-[min(58vh,520px)]")}
            {expandedChart === "competitors" && renderCompetitorChart("h-[min(58vh,520px)]")}
            {expandedChart === "diverging" && renderDivergingChart()}
          </>
        )}
      </dialog>
    </div>
  );
}
