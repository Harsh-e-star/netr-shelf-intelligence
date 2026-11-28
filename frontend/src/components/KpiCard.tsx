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
      className="flex flex-col justify-between rounded-lg border border-[#e2ebe6] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-[#c8ddd2]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {label}
          </div>
          <div className={`mt-1 text-2xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
            {value}
          </div>
        </div>
        {sparkData && sparkData.length > 1 && (
          <div className="h-10 w-20 shrink-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData}>
                <Line
                  type="monotone"
                  dataKey="v"
                  stroke={sparkColor}
                  strokeWidth={1.75}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
        {delta !== null && delta !== undefined && (
          <span
            className={`inline-flex items-center rounded px-1.5 py-0.5 font-medium tabular-nums ${
              delta >= 0
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {delta >= 0 ? (
              <TrendingUp className="mr-1 h-3 w-3" />
            ) : (
              <TrendingDown className="mr-1 h-3 w-3" />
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
