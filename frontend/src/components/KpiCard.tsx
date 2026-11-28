import { useId, useState } from "react";
import { Info, TrendingDown, TrendingUp } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

interface KpiCardProps {
  label: string;
  value: string;
  delta?: number | null;
  deltaUnit?: string;
  deltaLabel?: string;
  subtitle: string;
  explanation: string;
  accent?: "forest" | "emerald" | "slate" | "sponsored";
  sparkData?: Array<{ v: number | null }>;
  sparkColor?: string;
}

export function KpiCard({
  label,
  value,
  delta,
  deltaUnit = "pp",
  deltaLabel,
  subtitle,
  explanation,
  accent = "forest",
  sparkData,
  sparkColor = "#059669",
}: KpiCardProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const infoId = useId();

  const valueColor =
    accent === "forest"
      ? "text-[#064E3B]"
      : accent === "emerald"
        ? "text-[#047857]"
        : accent === "sponsored"
          ? "text-[#5B4694]"
          : "text-[#0F172A]";

  const measuredSparkPoints =
    sparkData?.filter((d) => d.v !== null && d.v !== undefined).length ?? 0;

  return (
    <div className="relative flex h-full min-w-0 flex-col rounded-lg border border-[#E2E8E5] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#c3d3cc]">
      <div className="flex min-h-7 items-start justify-between gap-1.5">
        <div className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-[#475569]">
          {label}
        </div>
        <button
          type="button"
          onClick={() => setInfoOpen((v) => !v)}
          aria-expanded={infoOpen}
          aria-controls={infoId}
          aria-label={`Explain ${label}`}
          title={explanation}
          className="shrink-0 rounded p-0.5 text-[#475569] transition-colors hover:bg-[#F5F8F7] hover:text-[#064E3B]"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-h-8 items-center justify-between gap-1">
        <div data-kpi-value className={`min-w-0 break-words text-lg font-semibold leading-tight tracking-tight tabular-nums sm:text-xl xl:text-[22px] ${valueColor}`}>
          {value}
        </div>
        {sparkData && measuredSparkPoints > 1 && (
          <div className="h-6 w-8 shrink-0 2xl:w-12" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData}>
                <YAxis hide domain={[0, "auto"]} />
                <Line
                  type="linear"
                  dataKey="v"
                  stroke={sparkColor}
                  strokeWidth={1.7}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
        {delta !== null && delta !== undefined && (
          <span
            className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 font-medium tabular-nums ${
              delta === 0 ? "bg-slate-100 text-slate-700" : delta > 0
                ? "bg-emerald-50 text-[#064E3B]"
                : "bg-red-50 text-[#B91C1C]"
            }`}
          >
            {delta === 0 ? null : delta > 0 ? (
              <TrendingUp className="mr-1 h-3 w-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="mr-1 h-3 w-3" aria-hidden="true" />
            )}
            {delta > 0 ? "+" : ""}
            {delta} {deltaUnit}
            {deltaLabel ? ` ${deltaLabel}` : ""}
          </span>
        )}
        <span className="leading-snug text-[#475569] tabular-nums">{subtitle}</span>
      </div>
      {infoOpen && (
        <div
          id={infoId}
          role="region"
          aria-label={`${label} definition`}
          className="mt-2 rounded-md border border-[#E2E8E5] bg-[#F5F8F7] p-2 text-[11px] leading-relaxed text-[#0F172A]"
        >
          {explanation}
        </div>
      )}

    </div>
  );
}
