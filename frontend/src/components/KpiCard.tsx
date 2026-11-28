import { Line, LineChart, ResponsiveContainer } from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  delta?: number | null;
  deltaUnit?: string;
  deltaLabel?: string;
  subtitle: string;
  tooltip?: string;
  accent?: "forest" | "emerald" | "slate";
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
  tooltip,
  accent = "forest",
  sparkData,
  sparkColor = "#059669",
}: KpiCardProps) {
  const valueColor =
    accent === "forest"
      ? "text-[#064e3b]"
      : accent === "emerald"
        ? "text-emerald-700"
        : "text-slate-900";

  return (
    <div
      title={tooltip}
      className="flex min-w-0 flex-col justify-between rounded-lg border border-[#e2ebe6] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#c8ddd2]"
    >
      <div className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-2">
        <div className={`text-xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
          {value}
        </div>
        {sparkData && sparkData.length > 1 && (
          <div className="h-7 w-14 shrink-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData}>
                <Line
                  type="linear"
                  dataKey="v"
                  stroke={sparkColor}
                  strokeWidth={1.6}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
        {delta !== null && delta !== undefined && (
          <span
            className={`inline-flex items-center rounded px-1 py-0.5 font-medium tabular-nums ${
              delta >= 0
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {delta >= 0 ? (
              <TrendingUp className="mr-0.5 h-2.5 w-2.5" />
            ) : (
              <TrendingDown className="mr-0.5 h-2.5 w-2.5" />
            )}
            {delta > 0 ? "+" : ""}
            {delta} {deltaUnit}
            {deltaLabel ? ` ${deltaLabel}` : ""}
          </span>
        )}
        <span className="truncate text-slate-500 tabular-nums">{subtitle}</span>
      </div>
    </div>
  );
}
