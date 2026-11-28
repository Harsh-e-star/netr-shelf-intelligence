import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  Bot,
  CheckCircle2,
  Database,
  Filter,
  LayoutDashboard,
  Loader2,
  Menu,
  PackageX,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldAlert,
  TableProperties,
  X,
} from "lucide-react";
import { AskDrawer } from "./components/AskDrawer";
import { ChartsSection } from "./components/ChartsSection";
import { KpiCard } from "./components/KpiCard";
import type { DashboardSummary } from "./types/dashboard";

type SortField = "monthly_searches" | "total_visibility" | "visibility_change_pp";

export default function App() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [startDay, setStartDay] = useState("");
  const [endDay, setEndDay] = useState("");
  const [city, setCity] = useState("");
  const [storeId, setStoreId] = useState("");
  const [keyword, setKeyword] = useState("");
  const [kwSearch, setKwSearch] = useState("");
  const [stockSearch, setStockSearch] = useState("");

  const [askOpen, setAskOpen] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [sortBy, setSortBy] = useState<SortField>("monthly_searches");
  const [sortAsc, setSortAsc] = useState(false);

  const hasFilters = Boolean(startDay || endDay || city || storeId || keyword);

  function resetFilters() {
    setStartDay("");
    setEndDay("");
    setCity("");
    setStoreId("");
    setKeyword("");
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAskOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (startDay) params.set("start_day", startDay);
    if (endDay) params.set("end_day", endDay);
    if (city) params.set("city", city);
    if (storeId) params.set("store_id", storeId);
    if (keyword) params.set("keyword", keyword);

    setLoading(true);
    fetch(`/api/dashboard/summary?${params.toString()}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: DashboardSummary) => {
        setData(d);
        setError(null);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [startDay, endDay, city, storeId, keyword]);

  // Latest measured day & previous-day comparison directly from real trends
  const latestDayStats = useMemo(() => {
    if (!data?.trends) return null;
    const valid = data.trends.filter((t) => t.total_visibility !== null);
    if (!valid.length) return null;
    const latest = valid[valid.length - 1];
    const prev = valid.length >= 2 ? valid[valid.length - 2] : null;
    const delta =
      prev && latest.total_visibility !== null && prev.total_visibility !== null
        ? Number((latest.total_visibility - prev.total_visibility).toFixed(2))
        : null;
    return { day: latest.day, total: latest.total_visibility, prevDay: prev?.day ?? null, delta };
  }, [data?.trends]);

  const sortedKeywords = useMemo(() => {
    if (!data?.keywords) return [];
    const q = kwSearch.trim().toLowerCase();
    const filtered = q ? data.keywords.filter((k) => k.keyword.toLowerCase().includes(q)) : [...data.keywords];
    filtered.sort((a, b) => {
      const av = a[sortBy] ?? -9999;
      const bv = b[sortBy] ?? -9999;
      return sortAsc ? av - bv : bv - av;
    });
    return filtered;
  }, [data?.keywords, sortBy, sortAsc, kwSearch]);

  const filteredStock = useMemo(() => {
    if (!data?.stock.issues) return [];
    const q = stockSearch.trim().toLowerCase();
    return q
      ? data.stock.issues.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.product_id.toLowerCase().includes(q) ||
            s.store_name.toLowerCase().includes(q)
        )
      : data.stock.issues;
  }, [data?.stock.issues, stockSearch]);

  function toggleSort(field: SortField) {
    if (sortBy === field) setSortAsc((v) => !v);
    else {
      setSortBy(field);
      setSortAsc(field === "visibility_change_pp");
    }
  }

  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-lg border border-red-200 bg-white p-6 text-center shadow-xs">
        <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-red-600" />
        <h1 className="text-base font-semibold text-slate-900">Unable to load Netr Shelf Intelligence</h1>
        <p className="mt-1 text-xs text-slate-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis;
  const quality = data?.quality;
  const meta = data?.metadata;

  const navItems = [
    { id: "overview", label: "Morning Overview", icon: LayoutDashboard },
    { id: "charts", label: "Trends & Heatmap", icon: BarChart3 },
    { id: "tables", label: "Keywords & Stock", icon: TableProperties },
  ];

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#f6faf8] text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[#e2ebe6] bg-white transition-all duration-150 lg:flex ${
          sidebarCollapsed ? "w-14" : "w-56"
        }`}
      >
        <div className="flex h-13 items-center justify-between border-b border-[#e2ebe6] px-3">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-[#064e3b] text-[11px] font-bold text-white">
                N
              </div>
              <span className="text-xs font-semibold tracking-tight text-slate-900">Netr Intelligence</span>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label="Toggle sidebar"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50/70 hover:text-[#064e3b]"
              >
                <Icon className="h-4 w-4 shrink-0 text-emerald-700" />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </a>
            );
          })}
          <button
            onClick={() => setQualityOpen((v) => !v)}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50/70 hover:text-[#064e3b]"
          >
            <Database className="h-4 w-4 shrink-0 text-amber-600" />
            {!sidebarCollapsed && <span>Data Quality</span>}
          </button>
          <button
            onClick={() => setAskOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#064e3b] bg-emerald-50/60 hover:bg-emerald-100/70"
          >
            <Bot className="h-4 w-4 shrink-0 text-emerald-700" />
            {!sidebarCollapsed && <span>Ask AI Analyst</span>}
          </button>
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-[#e2ebe6] p-3 text-[11px] text-slate-500">
            <div className="font-semibold text-slate-700">Workspace: Peakfuel</div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              Synthetic QuickShelf Demo (Nov 1–14, 2026)
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-60 border-r border-[#e2ebe6] bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Netr Intelligence</span>
              <button onClick={() => setMobileNavOpen(false)} className="rounded p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMobileNavOpen(false)}
                  className="block rounded-md px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
          <div className="flex-1 bg-slate-900/20" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#e2ebe6] bg-white/95 backdrop-blur-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-sm font-semibold tracking-tight text-slate-900">
                    Peakfuel Shelf Visibility
                  </h1>
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                    Synthetic QuickShelf Demo
                  </span>
                  {loading && data && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                      <Loader2 className="h-3 w-3 animate-spin" /> Updating
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Latest Day: <span className="font-medium text-slate-700">{latestDayStats?.day ?? data?.reporting_date ?? "—"}</span>
                  {" · "}Window: {data?.date_range?.[0] ?? "—"} → {data?.date_range?.[1] ?? "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setQualityOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  quality?.quality_state === "complete"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100/60"
                    : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/60"
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                <span>
                  Quality: {quality?.quality_state ?? "—"} ({quality?.unweighted_first_screen_coverage_pct ?? 0}%)
                </span>
              </button>

              <button
                onClick={() => setAskOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#065f46] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#064e3b]"
              >
                <Bot className="h-3.5 w-3.5" />
                <span>Ask AI Analyst</span>
                <kbd className="hidden rounded bg-emerald-800 px-1 py-0.5 text-[10px] font-normal text-emerald-100 sm:inline">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          {/* Filter Strip + Active Filter Pills */}
          <div className="border-t border-slate-100 bg-[#fafdfb] px-4 py-2 sm:px-6">
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <span className="col-span-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 sm:col-span-1">
                <Filter className="h-3 w-3" /> Filters:
              </span>
              <select
                value={startDay}
                onChange={(e) => setStartDay(e.target.value)}
                aria-label="Start Day"
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none sm:w-auto"
              >
                <option value="">From: Nov 1</option>
                {meta?.days.map((d) => (
                  <option key={d} value={d}>From {d}</option>
                ))}
              </select>
              <select
                value={endDay}
                onChange={(e) => setEndDay(e.target.value)}
                aria-label="End Day"
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none sm:w-auto"
              >
                <option value="">To: Nov 14</option>
                {meta?.days.map((d) => (
                  <option key={d} value={d}>To {d}</option>
                ))}
              </select>
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setStoreId("");
                }}
                aria-label="City"
                className="min-w-0 max-w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">All Cities</option>
                {meta?.cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                aria-label="Store"
                className="min-w-0 max-w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">All Stores</option>
                {meta?.stores
                  .filter((s) => !city || s.city === city)
                  .map((s) => (
                    <option key={s.store_id} value={s.store_id}>
                      {s.store_id} · {s.name}
                    </option>
                  ))}
              </select>
              <select
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                aria-label="Keyword"
                className="min-w-0 max-w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">All Keywords</option>
                {meta?.keywords.map((k) => (
                  <option key={k.keyword} value={k.keyword}>{k.keyword}</option>
                ))}
              </select>

              {hasFilters && (
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              )}
            </div>

            {hasFilters && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">Active:</span>
                {city && (
                  <button onClick={() => setCity("")} className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-900">
                    City: {city} ×
                  </button>
                )}
                {storeId && (
                  <button onClick={() => setStoreId("")} className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-900">
                    Store: {storeId} ×
                  </button>
                )}
                {keyword && (
                  <button onClick={() => setKeyword("")} className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-900">
                    Keyword: {keyword} ×
                  </button>
                )}
                {(startDay || endDay) && (
                  <button
                    onClick={() => {
                      setStartDay("");
                      setEndDay("");
                    }}
                    className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-900"
                  >
                    Dates: {startDay || "Nov 1"} → {endDay || "Nov 14"} ×
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
          {loading && !data && (
            <div className="rounded-lg border border-[#e2ebe6] bg-white p-10 text-center text-xs text-slate-500">
              Loading deterministic shelf analytics...
            </div>
          )}

          {data && (
            <>
              {/* Collapsible Data Quality Diagnostics with Coverage Progress Bars */}
              {qualityOpen && quality && (
                <section className="rounded-lg border border-amber-200 bg-white p-4 shadow-2xs">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-600" />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                        Data Quality &amp; Measurement Coverage Diagnostics
                      </h2>
                    </div>
                    <button
                      onClick={() => setQualityOpen(false)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      Close
                    </button>
                  </div>

                  {/* Coverage Progress Bars */}
                  <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      { label: "First-Screen Coverage (Pos 1–8)", pct: quality.unweighted_first_screen_coverage_pct, color: "bg-emerald-600" },
                      { label: "Full-Search Coverage (Pages 1–3)", pct: quality.unweighted_full_coverage_pct, color: "bg-amber-500" },
                      { label: "Search-Volume Weighted Coverage", pct: quality.weighted_first_screen_coverage_pct, color: "bg-[#064e3b]" },
                    ].map((bar) => (
                      <div key={bar.label} className="rounded border border-slate-200 bg-slate-50/50 p-2.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{bar.label}</span>
                          <span className="font-semibold tabular-nums text-slate-900">{bar.pct}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div className={`h-full ${bar.color}`} style={{ width: `${Math.min(100, bar.pct)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                    <div className="rounded border border-slate-200 p-2">
                      <div className="text-[11px] text-slate-500">Partial Searches</div>
                      <div className="font-semibold tabular-nums text-amber-700">{quality.partial_searches}</div>
                    </div>
                    <div className="rounded border border-slate-200 p-2">
                      <div className="text-[11px] text-slate-500">Quarantined</div>
                      <div className="font-semibold tabular-nums text-red-700">{quality.quarantined_responses}</div>
                    </div>
                    <div className="rounded border border-slate-200 p-2">
                      <div className="text-[11px] text-slate-500">Legit Empty</div>
                      <div className="font-semibold tabular-nums">{quality.legitimate_empty_searches}</div>
                    </div>
                    <div className="rounded border border-slate-200 p-2">
                      <div className="text-[11px] text-slate-500">Retries / 429s</div>
                      <div className="font-semibold tabular-nums">
                        {quality.crawl_stats.retries} / {quality.crawl_stats.rate_limits}
                      </div>
                    </div>
                  </div>

                  {quality.by_failure_reason.length > 0 && (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                          <tr>
                            <th className="py-1.5">Issue Type</th>
                            <th className="py-1.5">Severity</th>
                            <th className="py-1.5">Count</th>
                            <th className="py-1.5">Days</th>
                            <th className="py-1.5">Stores</th>
                          </tr>
                        </thead>
                        <tbody>
                          {quality.by_failure_reason.map((fr, i) => (
                            <tr key={i} className="border-b border-slate-100">
                              <td className="py-1.5 font-medium">{fr.issue_type}</td>
                              <td className="py-1.5">{fr.severity}</td>
                              <td className="py-1.5 tabular-nums">{fr.count}</td>
                              <td className="py-1.5">{fr.days}</td>
                              <td className="py-1.5">{fr.stores}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* Overview: 5 KPI Cards with Sparklines + Morning Briefing + Priority Actions */}
              <section id="overview" className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <KpiCard
                    label="Window Visibility"
                    value={kpis?.total_visibility !== null ? `${kpis?.total_visibility}%` : "Unmeasured"}
                    delta={kpis?.comparison?.total_delta_pp}
                    deltaLabel="WoW"
                    subtitle={`${kpis?.comparison?.matched_pairs ?? 0} matched pairs`}
                    tooltip="Rank-weighted visibility (1/log2(rank+1)) across positions 1-8, weighted by monthly search volume."
                    accent="forest"
                    sparkData={data.trends.map((t) => ({ v: t.total_visibility }))}
                    sparkColor="#064e3b"
                  />
                  <KpiCard
                    label={`Latest Day (${latestDayStats?.day?.slice(5) ?? "—"})`}
                    value={latestDayStats?.total !== null && latestDayStats?.total !== undefined ? `${latestDayStats.total}%` : "Unmeasured"}
                    delta={latestDayStats?.delta}
                    deltaLabel="vs prev day"
                    subtitle={latestDayStats?.prevDay ? `Prior: ${latestDayStats.prevDay.slice(5)}` : "Single day"}
                    tooltip="Latest measured day total visibility compared with the immediately preceding measured day."
                    accent="forest"
                    sparkData={data.trends.map((t) => ({ v: t.total_visibility }))}
                    sparkColor="#059669"
                  />
                  <KpiCard
                    label="Organic Visibility"
                    value={kpis?.organic_visibility !== null ? `${kpis?.organic_visibility}%` : "Unmeasured"}
                    delta={kpis?.comparison?.organic_delta_pp}
                    deltaLabel="WoW"
                    subtitle="Earned first-screen slots"
                    accent="emerald"
                    sparkData={data.trends.map((t) => ({ v: t.organic_visibility }))}
                    sparkColor="#059669"
                  />
                  <KpiCard
                    label="Sponsored Visibility"
                    value={kpis?.sponsored_visibility !== null ? `${kpis?.sponsored_visibility}%` : "Unmeasured"}
                    delta={kpis?.comparison?.sponsored_delta_pp}
                    deltaLabel="WoW"
                    subtitle={`Ad dependency: ${kpis?.ad_dependency_pct !== null ? `${kpis?.ad_dependency_pct}%` : "—"}`}
                    accent="slate"
                    sparkData={data.trends.map((t) => ({ v: t.sponsored_visibility }))}
                    sparkColor="#0f766e"
                  />
                  <KpiCard
                    label="Search-Observed Stock"
                    value={kpis?.observed_stock_availability_pct !== null ? `${kpis?.observed_stock_availability_pct}%` : "Unmeasured"}
                    subtitle={`${data.stock.issues.length} repeated OOS SKUs · ${kpis?.weighted_coverage_pct ?? 0}% cov`}
                    accent="emerald"
                    sparkData={data.trends.map((t) => ({ v: t.unweighted_coverage_pct }))}
                    sparkColor="#10b981"
                  />
                </div>

                {/* Compact Morning Briefing + Priority Action Cards */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="rounded-lg border border-[#cfe3d8] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-5">
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#064e3b]">
                          30-Second Morning Briefing
                        </h2>
                      </div>
                      <span className="text-[11px] text-slate-400">Deterministic</span>
                    </div>
                    <dl className="space-y-2 text-xs">
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-semibold text-slate-800">Summary</dt>
                        <dd className="text-slate-600">{data.briefing.headline}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-semibold text-slate-800">Trend</dt>
                        <dd className="text-slate-600">{data.briefing.movement}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-semibold text-slate-800">Top Loss</dt>
                        <dd className="text-slate-700">{data.briefing.top_loss}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 font-semibold text-slate-800">Stock</dt>
                        <dd className="text-slate-600">{data.briefing.stock_note}</dd>
                      </div>
                      <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-800">Trust:</span> {data.briefing.caveat}
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-7">
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                        Priority Action Center
                      </h2>
                      <span className="text-[11px] text-slate-500">Ranked by search volume × loss</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {data.priority_actions.slice(0, 6).map((a, i) => (
                        <div
                          key={i}
                          className="flex flex-col justify-between rounded-md border border-slate-200 bg-[#fbfdfc] p-2.5 text-xs"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-semibold text-slate-900">{a.keyword}</span>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                  a.severity === "high"
                                    ? "border border-red-200 bg-red-50 text-red-700"
                                    : "border border-amber-200 bg-amber-50 text-amber-800"
                                }`}
                              >
                                {a.severity}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">{a.scope}</div>
                            <p className="mt-1 text-[11px] leading-snug text-slate-600">{a.evidence}</p>
                          </div>
                          <div className="mt-2 border-t border-slate-100 pt-1.5 text-[11px] font-medium text-[#064e3b]">
                            → {a.recommended_action}
                          </div>
                        </div>
                      ))}
                      {data.priority_actions.length === 0 && (
                        <div className="col-span-2 py-6 text-center text-xs text-slate-400">
                          No priority actions for the active filters.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Charts & Store Heatmap */}
              <section id="charts">
                <ChartsSection
                  data={data}
                  selectedStoreId={storeId}
                  onSelectStore={setStoreId}
                  selectedKeyword={keyword}
                  onSelectKeyword={setKeyword}
                />
              </section>

              {/* Dense Tables with Sticky Headers, Search & Sorting */}
              <section id="tables" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                        Keyword Intelligence
                      </h2>
                      <p className="text-[11px] text-slate-500">Click row to filter dashboard</p>
                    </div>
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1.5 left-2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={kwSearch}
                        onChange={(e) => setKwSearch(e.target.value)}
                        placeholder="Search keywords..."
                        aria-label="Search keywords"
                        className="w-40 rounded border border-slate-200 py-1 pr-2 pl-7 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="max-h-72 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 border-b border-slate-200 bg-white text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="py-1.5">Keyword</th>
                          <th className="py-1.5 text-right">
                            <button onClick={() => toggleSort("monthly_searches")} className="inline-flex items-center gap-0.5 hover:text-slate-800">
                              Vol/mo <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </th>
                          <th className="py-1.5 text-right">Organic</th>
                          <th className="py-1.5 text-right">
                            <button onClick={() => toggleSort("total_visibility")} className="inline-flex items-center gap-0.5 hover:text-slate-800">
                              Total <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </th>
                          <th className="py-1.5 text-right">
                            <button onClick={() => toggleSort("visibility_change_pp")} className="inline-flex items-center gap-0.5 hover:text-slate-800">
                              Δ <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </th>
                          <th className="py-1.5 pl-3">Top Comp.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedKeywords.map((k) => (
                          <tr
                            key={k.keyword}
                            onClick={() => setKeyword(keyword === k.keyword ? "" : k.keyword)}
                            className={`cursor-pointer border-b border-slate-100 transition-colors hover:bg-emerald-50/40 ${
                              keyword === k.keyword ? "bg-emerald-50/70" : ""
                            }`}
                          >
                            <td className="py-1.5 font-medium text-slate-900">{k.keyword}</td>
                            <td className="py-1.5 text-right tabular-nums text-slate-600">
                              {k.monthly_searches.toLocaleString()}
                            </td>
                            <td className="py-1.5 text-right tabular-nums">{k.organic_visibility}%</td>
                            <td className="py-1.5 text-right tabular-nums font-medium">{k.total_visibility}%</td>
                            <td
                              className={`py-1.5 text-right tabular-nums font-medium ${
                                (k.visibility_change_pp ?? 0) < 0 ? "text-red-700" : "text-emerald-700"
                              }`}
                            >
                              {k.visibility_change_pp !== null
                                ? `${k.visibility_change_pp > 0 ? "+" : ""}${k.visibility_change_pp} pp`
                                : "—"}
                            </td>
                            <td className="py-1.5 pl-3 text-slate-600">{k.top_competitor ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <PackageX className="h-4 w-4 text-red-600" />
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                          Stock Intelligence
                        </h2>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Search-observed · {data.stock.stock_conflicts_excluded} conflicts excluded
                      </p>
                    </div>
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1.5 left-2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={stockSearch}
                        onChange={(e) => setStockSearch(e.target.value)}
                        placeholder="Search SKU or store..."
                        aria-label="Search stock issues"
                        className="w-40 rounded border border-slate-200 py-1 pr-2 pl-7 text-xs focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="max-h-72 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 border-b border-slate-200 bg-white text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="py-1.5">Product</th>
                          <th className="py-1.5">Store</th>
                          <th className="py-1.5 text-right">Availability</th>
                          <th className="py-1.5 text-right">Streak</th>
                          <th className="py-1.5 pl-3">Latest</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStock.slice(0, 25).map((s) => {
                          const availPct = Math.round(100 - s.oos_rate_pct);
                          return (
                            <tr key={`${s.product_id}-${s.store_id}`} className="border-b border-slate-100 last:border-none">
                              <td className="py-1.5 font-medium text-slate-900">
                                {s.title} <span className="text-slate-400">({s.product_id})</span>
                              </td>
                              <td className="py-1.5 text-slate-600">
                                {s.store_id} · {s.store_name}
                              </td>
                              <td className="py-1.5 text-right tabular-nums">
                                <div className="inline-flex items-center gap-1.5">
                                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-red-100">
                                    <div className="h-full bg-emerald-600" style={{ width: `${availPct}%` }} />
                                  </div>
                                  <span className="text-slate-700">{availPct}%</span>
                                </div>
                              </td>
                              <td className="py-1.5 text-right tabular-nums text-slate-600">
                                {s.consecutive_oos_days_at_end}d
                              </td>
                              <td className="py-1.5 pl-3">
                                <span
                                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                    s.latest_status === "out_of_stock"
                                      ? "border border-red-200 bg-red-50 text-red-700"
                                      : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                  }`}
                                >
                                  {s.latest_status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredStock.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-slate-400">
                              No repeated out-of-stock issues match the current filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      <AskDrawer
        open={askOpen}
        onClose={() => setAskOpen(false)}
        filters={{
          reportingDate: data?.reporting_date ?? null,
          startDay,
          endDay,
          city,
          storeId,
          keyword,
        }}
      />
    </div>
  );
}
