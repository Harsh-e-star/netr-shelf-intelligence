import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  Database,
  Filter,
  LayoutDashboard,
  Menu,
  PackageX,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  TableProperties,
  X,
} from "lucide-react";
import { ChartsSection } from "./components/ChartsSection";
import { KpiCard } from "./components/KpiCard";
import type { DashboardSummary } from "./types/dashboard";

const AskDrawer = lazy(() => import("./components/AskDrawer"));

type SortField = "monthly_searches" | "total_visibility" | "visibility_change_pp";
type SectionId = "overview" | "charts" | "actions" | "tables";

const TABLE_PAGE_SIZE = 6;

function humanizeIssueType(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .replace(/\bhttp\b/gi, "HTTP")
    .replace(/\bapi\b/gi, "API")
    .replace(/^\w/, (c) => c.toUpperCase());
}

function formatDelta(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(2)} pp`;
}

export default function App() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const [startDay, setStartDay] = useState("");
  const [endDay, setEndDay] = useState("");
  const [city, setCity] = useState("");
  const [storeId, setStoreId] = useState("");
  const [keyword, setKeyword] = useState("");
  const [kwSearch, setKwSearch] = useState("");
  const [stockSearch, setStockSearch] = useState("");

  const [askOpen, setAskOpen] = useState(false);
  const [askMounted, setAskMounted] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showAllActions, setShowAllActions] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("overview");

  const [sortBy, setSortBy] = useState<SortField>("monthly_searches");
  const [sortAsc, setSortAsc] = useState(false);
  const [kwPage, setKwPage] = useState(1);
  const [stockPage, setStockPage] = useState(1);
  const [stockSort, setStockSort] = useState<"streak" | "availability">("streak");

  const activeFilterCount = [startDay, endDay, city, storeId, keyword].filter(Boolean).length;
  const hasFilters = activeFilterCount > 0;

  function openAskDrawer() {
    setAskMounted(true);
    setAskOpen(true);
  }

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
        setAskMounted(true);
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
    setError(null);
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
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [startDay, endDay, city, storeId, keyword, retryCount]);

  useEffect(() => {
    if (!data || typeof IntersectionObserver === "undefined") return;
    const ids: SectionId[] = ["overview", "charts", "actions", "tables"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { rootMargin: "-120px 0px -45% 0px", threshold: [0.1, 0.35] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [data]);

  const latestDayStats = data?.briefing.latest_measured_day;
  const dailyComparison = latestDayStats?.comparison;

  const sortedKeywords = useMemo(() => {
    if (!data?.keywords) return [];
    const q = kwSearch.trim().toLowerCase();
    const filtered = q
      ? data.keywords.filter((k) => k.keyword.toLowerCase().includes(q))
      : [...data.keywords];
    filtered.sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av == null) return bv == null ? 0 : 1;
      if (bv == null) return -1;
      return sortAsc ? av - bv : bv - av;
    });
    return filtered;
  }, [data?.keywords, sortBy, sortAsc, kwSearch]);

  const filteredStock = useMemo(() => {
    if (!data?.stock.issues) return [];
    const q = stockSearch.trim().toLowerCase();
    const list = q
      ? data.stock.issues.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.product_id.toLowerCase().includes(q) ||
            s.store_name.toLowerCase().includes(q) ||
            s.store_id.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q)
        )
      : [...data.stock.issues];
    list.sort((a, b) => {
      const aOos = a.latest_status === "out_of_stock" ? 0 : 1;
      const bOos = b.latest_status === "out_of_stock" ? 0 : 1;
      if (aOos !== bOos) return aOos - bOos;
      if (stockSort === "availability" && a.oos_rate_pct !== b.oos_rate_pct) return b.oos_rate_pct - a.oos_rate_pct;
      if (b.consecutive_oos_days_at_end !== a.consecutive_oos_days_at_end) {
        return b.consecutive_oos_days_at_end - a.consecutive_oos_days_at_end;
      }
      if (b.oos_days !== a.oos_days) return b.oos_days - a.oos_days;
      return b.oos_rate_pct - a.oos_rate_pct;
    });
    return list;
  }, [data?.stock.issues, stockSearch, stockSort]);

  useEffect(() => {
    setKwPage(1);
  }, [startDay, endDay, city, storeId, keyword, kwSearch, sortBy, sortAsc]);

  useEffect(() => {
    setStockPage(1);
  }, [startDay, endDay, city, storeId, keyword, stockSearch, stockSort]);

  const kwTotalPages = Math.max(1, Math.ceil(sortedKeywords.length / TABLE_PAGE_SIZE));
  const pagedKeywords = sortedKeywords.slice(
    (kwPage - 1) * TABLE_PAGE_SIZE,
    kwPage * TABLE_PAGE_SIZE
  );

  const stockTotalPages = Math.max(1, Math.ceil(filteredStock.length / TABLE_PAGE_SIZE));
  const pagedStock = filteredStock.slice(
    (stockPage - 1) * TABLE_PAGE_SIZE,
    stockPage * TABLE_PAGE_SIZE
  );

  const topLostKeyword = useMemo(() => {
    if (!data?.keywords?.length) return null;
    const withDelta = data.keywords.filter((k) => k.visibility_change_pp !== null && k.visibility_change_pp < 0);
    if (!withDelta.length) return null;
    return withDelta.reduce((best, cur) =>
      (cur.visibility_change_pp ?? 0) < (best.visibility_change_pp ?? 0) ? cur : best
    );
  }, [data?.keywords]);

  const activeOosCount = useMemo(
    () => (data?.stock.issues ?? []).filter((i) => i.latest_status === "out_of_stock").length,
    [data?.stock.issues]
  );

  function toggleSort(field: SortField) {
    if (sortBy === field) setSortAsc((v) => !v);
    else {
      setSortBy(field);
      setSortAsc(field === "visibility_change_pp");
    }
  }

  function renderSortIcon(field: SortField) {
    if (sortBy !== field) return <ArrowUpDown className="h-3 w-3 text-[#64748B]" aria-hidden="true" />;
    return sortAsc ? (
      <ArrowUp className="h-3 w-3 text-[#064E3B]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#064E3B]" aria-hidden="true" />
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-xs" role="alert">
        <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-[#B91C1C]" aria-hidden="true" />
        <h1 className="text-base font-semibold text-[#0F172A]">Unable to load Netr Shelf Intelligence</h1>
        <p className="mt-1 text-xs text-[#475569]">{error}</p>
        <button
          type="button"
          onClick={() => setRetryCount((c) => c + 1)}
          className="mt-4 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#043d2e]"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis;
  const quality = data?.quality;
  const meta = data?.metadata;
  const topAction = data?.priority_actions[0];
  const topMover = data?.competitors.movers[0];

  const navItems: Array<{ id: SectionId; label: string; icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "charts", label: "Charts & Heatmap", icon: BarChart3 },
    { id: "actions", label: "Priority Actions", icon: ShieldAlert },
    { id: "tables", label: "Keywords & Stock", icon: TableProperties },
  ];

  const visibleActions = showAllActions
    ? (data?.priority_actions ?? [])
    : (data?.priority_actions ?? []).slice(0, 6);

  return (
    <div className="flex min-h-screen bg-[#F5F8F7] text-[#0F172A]">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Primary sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 self-start flex-col border-r border-[#E2E8E5] bg-white transition-all duration-150 lg:flex ${
          sidebarCollapsed ? "w-14" : "w-52"
        }`}
      >
        <div className="flex h-12 items-center justify-between border-b border-[#E2E8E5] px-3">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#064E3B] text-[11px] font-bold text-white">
                N
              </div>
              <span className="text-xs font-semibold tracking-tight text-[#0F172A]">Netr Intelligence</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            className="rounded-md p-1 text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Dashboard sections" className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveSection(item.id)}
                aria-current={isActive ? "location" : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs transition-colors ${
                  isActive
                    ? "bg-emerald-50 font-semibold text-[#064E3B]"
                    : "font-medium text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? "text-[#059669]" : "text-[#475569]"}`}
                  aria-hidden="true"
                />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => setQualityOpen((v) => !v)}
            aria-expanded={qualityOpen}
            title={sidebarCollapsed ? "Data Quality" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
              qualityOpen
                ? "bg-amber-50 font-semibold text-[#78350F]"
                : "font-medium text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
            }`}
          >
            <Database className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            {!sidebarCollapsed && <span>Data Quality</span>}
          </button>
          <button
            type="button"
            onClick={openAskDrawer}
            title={sidebarCollapsed ? "Ask AI Analyst" : undefined}
            className="flex w-full items-center gap-2.5 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-left text-xs font-semibold text-[#064E3B] transition-colors hover:bg-emerald-100/70"
          >
            <Bot className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
            {!sidebarCollapsed && <span>Ask AI Analyst</span>}
          </button>
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-[#E2E8E5] p-3 text-[11px] text-[#475569]">
            <div className="font-semibold text-[#0F172A]">Workspace: Peakfuel</div>
            <div className="mt-0.5 leading-snug text-[#475569]">
              Synthetic QuickShelf Demo (Nov 1–14, 2026)
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-[#E2E8E5] bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0F172A]">Netr Intelligence</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close menu"
                className="rounded-md p-1 text-[#475569] hover:bg-[#F5F8F7]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile sections" className="space-y-1">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className="block rounded-md px-2.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F5F8F7]"
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setQualityOpen((v) => !v);
                  setMobileNavOpen(false);
                }}
                className="block w-full rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#0F172A] hover:bg-[#F5F8F7]"
              >
                Data Quality
              </button>
            </nav>
          </div>
          <div className="flex-1 bg-slate-900/25" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E2E8E5] bg-white">
          <div className="mx-auto flex max-w-[1840px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="rounded-md p-1.5 text-[#475569] hover:bg-[#F5F8F7] lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-[#0F172A]">
                  Peakfuel Shelf Visibility
                </h1>
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-[#064E3B]">
                  Synthetic QuickShelf Demo
                </span>
                <span className="hidden text-[11.5px] text-[#475569] md:inline">
                  Latest:{" "}
                  <strong className="font-semibold text-[#0F172A]">
                    {latestDayStats?.day ?? "Unmeasured"}
                  </strong>
                </span>
                {loading && data && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-[#064E3B]">
                    Updating…
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQualityOpen((v) => !v)}
                aria-expanded={qualityOpen}
                aria-controls="data-quality-panel"
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  quality?.quality_state === "complete"
                    ? "border-emerald-200 bg-emerald-50 text-[#064E3B] hover:bg-emerald-100/70"
                    : "border-amber-300 bg-amber-50 text-[#78350F] hover:bg-amber-100/70"
                }`}
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Quality: {quality ? `${humanizeIssueType(quality.quality_state)} · ${quality.unweighted_first_screen_coverage_pct}% first screen` : "—"}
                </span>
              </button>

              <button
                type="button"
                onClick={openAskDrawer}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#043d2e]"
              >
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ask AI Analyst</span>
                <kbd className="hidden rounded bg-emerald-900 px-1.5 py-0.5 text-[10px] font-medium text-emerald-100 sm:inline">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          {/* Sticky Filter Toolbar */}
          <div className="border-t border-[#E2E8E5] bg-[#FAFDFB] px-4 py-1.5 sm:px-6">
            <div className="mx-auto flex max-w-[1840px] flex-col gap-2">
              <div className="flex items-center justify-between gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  aria-expanded={mobileFiltersOpen}
                  aria-controls="filter-controls"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8E5] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ""}</span>
                </button>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs font-medium text-[#475569]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
                  </button>
                )}
              </div>

              <div
                id="filter-controls"
                className={`${mobileFiltersOpen ? "flex" : "hidden"} flex-col gap-2 sm:flex sm:flex-row sm:flex-wrap sm:items-center sm:justify-between`}
              >
                <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                  <span className="hidden items-center gap-1 text-[11px] font-medium text-[#475569] sm:inline-flex">
                    <Filter className="h-3 w-3" aria-hidden="true" /> Filters:
                  </span>
                  <select
                    value={startDay}
                    onChange={(e) => setStartDay(e.target.value)}
                    aria-label="Start Day"
                    className="w-full rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs text-[#0F172A] focus:border-[#059669] sm:w-auto"
                  >
                    <option value="">{meta?.days[0] ? `From ${meta.days[0]}` : "Start of data"}</option>
                    {meta?.days
                      .filter((d) => !endDay || d <= endDay)
                      .map((d) => (
                        <option key={d} value={d}>
                          From {d}
                        </option>
                      ))}
                  </select>
                  <select
                    value={endDay}
                    onChange={(e) => setEndDay(e.target.value)}
                    aria-label="End Day"
                    className="w-full rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs text-[#0F172A] focus:border-[#059669] sm:w-auto"
                  >
                    <option value="">{meta?.days.length ? `To ${meta.days[meta.days.length - 1]}` : "End of data"}</option>
                    {meta?.days
                      .filter((d) => !startDay || d >= startDay)
                      .map((d) => (
                        <option key={d} value={d}>
                          To {d}
                        </option>
                      ))}
                  </select>
                  <select
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setStoreId("");
                    }}
                    aria-label="City"
                    className="w-full rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs text-[#0F172A] focus:border-[#059669] sm:w-auto"
                  >
                    <option value="">All Cities</option>
                    {meta?.cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    aria-label="Store"
                    className="w-full rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs text-[#0F172A] focus:border-[#059669] sm:w-auto"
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
                    className="col-span-2 w-full rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs text-[#0F172A] focus:border-[#059669] sm:col-span-1 sm:w-auto"
                  >
                    <option value="">All Keywords</option>
                    {meta?.keywords.map((k) => (
                      <option key={k.keyword} value={k.keyword}>
                        {k.keyword}
                      </option>
                    ))}
                  </select>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="hidden items-center justify-center gap-1 rounded-md border border-[#E2E8E5] bg-white px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A] sm:inline-flex"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
                    </button>
                  )}
                </div>

                {hasFilters && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {city && (
                      <button
                        type="button"
                        onClick={() => setCity("")}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-[#064E3B]"
                      >
                        City: {city} ×
                      </button>
                    )}
                    {storeId && (
                      <button
                        type="button"
                        onClick={() => setStoreId("")}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-[#064E3B]"
                      >
                        Store: {storeId} ×
                      </button>
                    )}
                    {keyword && (
                      <button
                        type="button"
                        onClick={() => setKeyword("")}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-[#064E3B]"
                      >
                        Keyword: {keyword} ×
                      </button>
                    )}
                    {(startDay || endDay) && (
                      <button
                        type="button"
                        onClick={() => {
                          setStartDay("");
                          setEndDay("");
                        }}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-[#064E3B]"
                      >
                        {startDay || meta?.days[0] || "Start"} → {endDay || meta?.days[meta.days.length - 1] || "End"} ×
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main id="main" aria-busy={loading} className="mx-auto w-full min-w-0 max-w-[1840px] space-y-4 px-4 py-4 sm:px-6">
          {error && data && (
            <div className="error-panel" role="alert">
              <span>Refresh failed ({error}). Showing last loaded metrics.</span>
              <button type="button" className="secondary-control" onClick={() => setRetryCount((c) => c + 1)}>
                Retry
              </button>
            </div>
          )}

          {loading && !data && (
            <div className="space-y-4" role="status" aria-label="Loading deterministic shelf analytics">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-lg border border-[#E2E8E5] bg-white p-3.5 motion-reduce:animate-none"
                  >
                    <div className="h-3 w-24 rounded bg-[#E2E8E5]" />
                    <div className="mt-3 h-6 w-20 rounded bg-[#E2E8E5]" />
                    <div className="mt-3 h-3 w-28 rounded bg-[#F5F8F7]" />
                  </div>
                ))}
              </div>
              <div className="h-28 animate-pulse rounded-lg border border-[#E2E8E5] bg-white motion-reduce:animate-none" />
              <div className="primary-charts">
                <div className="h-96 animate-pulse rounded-lg border border-[#E2E8E5] bg-white motion-reduce:animate-none" />
                <div className="h-96 animate-pulse rounded-lg border border-[#E2E8E5] bg-white motion-reduce:animate-none" />
              </div>
            </div>
          )}

          {data && (
            <>
              {/* Collapsible Data Quality Diagnostics (Collapsed by default; accessible from header) */}
              {qualityOpen && quality && (
                <section
                  id="data-quality-panel"
                  aria-label="Data quality diagnostics"
                  className="rounded-lg border border-amber-300 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                      <div>
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                          Data Quality &amp; Measurement Coverage Diagnostics
                        </h2>
                        <p className="text-[11px] text-[#475569]">
                          Unmeasured cells are excluded from denominators (never treated as zero).{" "}
                          {quality.partial_searches} partial searches failed on pages 2–3 while preserving positions 1–8.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQualityOpen(false)}
                      className="rounded-md border border-[#E2E8E5] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-[#F5F8F7] hover:text-[#0F172A]"
                    >
                      Close
                    </button>
                  </div>

                  <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      {
                        label: "First-Screen Coverage (Pos 1–8)",
                        pct: quality.unweighted_first_screen_coverage_pct,
                        detail: `${quality.first_screen_measured}/${quality.total_expected_tasks} tasks measured`,
                        color: "bg-[#059669]",
                      },
                      {
                        label: "Full-Search Coverage (Pages 1–3)",
                        pct: quality.unweighted_full_coverage_pct,
                        detail: `${quality.full_search_completed}/${quality.total_expected_tasks} complete`,
                        color: "bg-[#D97706]",
                      },
                      {
                        label: "Search-Volume Weighted Coverage",
                        pct: quality.weighted_first_screen_coverage_pct,
                        detail: "Share of monthly search demand measured",
                        color: "bg-[#064E3B]",
                      },
                    ].map((bar) => (
                      <div key={bar.label} className="rounded-md border border-[#E2E8E5] bg-[#F5F8F7] p-3">
                        <div className="flex justify-between gap-2 text-xs">
                          <span className="font-medium text-[#0F172A]">{bar.label}</span>
                          <span className="font-semibold tabular-nums text-[#064E3B]">{bar.pct}%</span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label={bar.label}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={bar.pct}
                          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
                        >
                          <div className={`h-full ${bar.color}`} style={{ width: `${Math.min(100, bar.pct)}%` }} />
                        </div>
                        <div className="mt-1.5 text-[11px] text-[#475569] tabular-nums">{bar.detail}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-md border border-[#E2E8E5] p-2.5">
                      <div className="text-[11px] text-[#475569]">Partial Searches</div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#B45309]">
                        {quality.partial_searches}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E2E8E5] p-2.5">
                      <div className="text-[11px] text-[#475569]">Verified Empty</div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#0F172A]">
                        {quality.legitimate_empty_searches}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E2E8E5] p-2.5">
                      <div className="text-[11px] text-[#475569]">Quarantined</div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#B91C1C]">
                        {quality.quarantined_responses}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E2E8E5] p-2.5">
                      <div className="text-[11px] text-[#475569]">Failed Searches</div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#B91C1C]">
                        {quality.failed_searches}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E2E8E5] p-2.5">
                      <div className="text-[11px] text-[#475569]">Pages / Requests</div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#0F172A]">
                        {quality.crawl_stats.pages_validated.toLocaleString()} /{" "}
                        {quality.crawl_stats.requests_attempted.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#E2E8E5] p-2.5">
                      <div className="text-[11px] text-[#475569]">Retries / 429s</div>
                      <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#0F172A]">
                        {quality.crawl_stats.retries} / {quality.crawl_stats.rate_limits}
                      </div>
                    </div>
                  </div>

                  {quality.by_failure_reason.length > 0 && (
                    <div className="mt-3 rounded-md border border-[#E2E8E5] bg-[#F5F8F7] px-3 py-2 text-[11px] text-[#475569]">
                      <span className="font-semibold text-[#0F172A]">Issue breakdown: </span>
                      {quality.by_failure_reason.map((fr, idx) => (
                        <span key={`${fr.issue_type}-${idx}`}>
                          {idx > 0 ? " · " : ""}
                          {humanizeIssueType(fr.issue_type)}: {fr.count} ({fr.days})
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Overview: 6 Aligned KPI Cards + Executive 30s Morning Briefing */}
              <section id="overview" className="space-y-3">
                <div className="grid grid-cols-2 items-stretch gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-6">
                  <KpiCard
                    label="Window Visibility"
                    value={kpis?.total_visibility !== null ? `${kpis?.total_visibility}%` : "Unmeasured"}
                    delta={kpis?.comparison?.total_delta_pp}
                    deltaLabel="window"
                    subtitle={`${data.date_range[0]?.slice(5) ?? "—"}→${data.date_range[1]?.slice(5) ?? "—"} · ${kpis?.comparison?.matched_pairs ?? 0} matched`}
                    explanation="Average first-screen (positions 1–8) rank-weighted visibility across the selected window, weighted by monthly keyword search volume."
                    accent="forest"
                    sparkData={data.trends.map((t) => ({ v: t.total_visibility }))}
                    sparkColor="#064E3B"
                  />
                  <KpiCard
                    label="Latest Day Visibility"
                    value={latestDayStats ? `${latestDayStats.total_visibility.toFixed(2)}%` : "Unmeasured"}
                    delta={dailyComparison?.total_delta_pp}
                    deltaLabel="1d"
                    subtitle={
                      latestDayStats
                        ? `${latestDayStats.day.slice(5)}${dailyComparison ? ` vs ${latestDayStats.previous_day.slice(5)}` : " · no prior match"}`
                        : "Unmeasured in window"
                    }
                    explanation="Visibility on the latest measured day within the selected filters, compared with matched store–keyword pairs on the immediately preceding calendar day."
                    accent="forest"
                    sparkData={data.trends.map((t) => ({ v: t.total_visibility }))}
                    sparkColor="#059669"
                  />
                  <KpiCard
                    label="Organic Share"
                    value={kpis?.organic_visibility !== null ? `${kpis?.organic_visibility}%` : "Unmeasured"}
                    delta={kpis?.comparison?.organic_delta_pp}
                    deltaLabel="window"
                    subtitle="Earned positions 1–8"
                    explanation="Portion of first-screen rank-weighted visibility earned organically (excluding sponsored ad slots)."
                    accent="emerald"
                    sparkData={data.trends.map((t) => ({ v: t.organic_visibility }))}
                    sparkColor="#059669"
                  />
                  <KpiCard
                    label="Sponsored Share"
                    value={kpis?.sponsored_visibility !== null ? `${kpis?.sponsored_visibility}%` : "Unmeasured"}
                    delta={kpis?.comparison?.sponsored_delta_pp}
                    deltaLabel="window"
                    subtitle={`Ad dependency ${kpis?.ad_dependency_pct ?? "—"}%`}
                    explanation="Portion of first-screen rank-weighted visibility driven by paid/sponsored slots. Ad dependency shows sponsored share divided by total visibility."
                    accent="sponsored"
                    sparkData={data.trends.map((t) => ({ v: t.sponsored_visibility }))}
                    sparkColor="#6D59A8"
                  />
                  <KpiCard
                    label="Observed Stock"
                    value={
                      kpis?.observed_stock_availability_pct !== null
                        ? `${kpis?.observed_stock_availability_pct}%`
                        : "Unmeasured"
                    }
                    subtitle={`${data.stock.issues.length} OOS pairs · ${activeOosCount} active`}
                    explanation="In-stock rate deduplicated across validated (product, store, day) search observations, excluding multi-keyword stock conflicts. No daily trend series is plotted."
                    accent="emerald"
                  />
                  <KpiCard
                    label="Weighted Coverage"
                    value={`${kpis?.weighted_coverage_pct ?? 0}%`}
                    subtitle={`${kpis?.eligible_observations ?? 0}/${kpis?.expected_observations ?? 0} cells`}
                    explanation="Share of expected search demand whose positions 1–8 passed validation. Unmeasured cells stay outside denominators."
                    accent="slate"
                    sparkData={data.trends.map((t) => ({ v: t.weighted_coverage_pct }))}
                    sparkColor="#10B981"
                  />
                </div>

                {/* Executive Morning Briefing */}
                <section
                  aria-labelledby="briefing-title"
                  className="overflow-hidden rounded-lg border border-[#E2E8E5] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E5] bg-[#F8FBFA] px-4 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 id="briefing-title" className="text-xs font-semibold uppercase tracking-wider text-[#064E3B]">
                        Executive Morning Briefing
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
                      <a href="#stock" className="text-[#064E3B] underline underline-offset-2 hover:text-[#047857]">
                        Check stock
                      </a>
                      <a href="#slot-changes" className="text-[#064E3B] underline underline-offset-2 hover:text-[#047857]">
                        Placement shifts
                      </a>
                      <a href="#actions" className="text-[#064E3B] underline underline-offset-2 hover:text-[#047857]">
                        Action center
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-[#E2E8E5] sm:grid-cols-2 sm:divide-y-0 sm:divide-x xl:grid-cols-4">
                    <div className="px-3 py-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                        Latest measured day{latestDayStats ? ` · ${latestDayStats.day.slice(5)}` : ""}
                      </div>
                      {latestDayStats ? (
                        <>
                          <div className="mt-1 flex flex-wrap items-baseline gap-2">
                            <span className="text-base font-semibold tabular-nums text-[#064E3B]">
                              {latestDayStats.total_visibility.toFixed(2)}%
                            </span>
                            {dailyComparison && (
                              <span
                                className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                  dailyComparison.total_delta_pp < 0
                                    ? "bg-red-50 text-[#B91C1C]"
                                    : "bg-emerald-50 text-[#064E3B]"
                                }`}
                              >
                                {formatDelta(dailyComparison.total_delta_pp)} vs {latestDayStats.previous_day.slice(5)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11.5px] leading-snug text-[#475569] tabular-nums">
                            {dailyComparison
                              ? `${dailyComparison.period_a_total.toFixed(2)}% → ${dailyComparison.period_b_total.toFixed(2)}% · ${dailyComparison.matched_pairs} matched pairs`
                              : `Measured on ${latestDayStats.day}; no matched prior day in scope.`}
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 text-xs text-[#475569]">
                          First-screen visibility is unmeasured in this window.
                        </p>
                      )}
                    </div>

                    <div className="px-3 py-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                        Matched window &amp; key loss
                      </div>
                      {kpis?.total_visibility != null ? (
                        <>
                          <div className="mt-1 flex flex-wrap items-baseline gap-2">
                            <span className="text-base font-semibold tabular-nums text-[#0F172A]">
                              {kpis.total_visibility.toFixed(2)}% avg
                            </span>
                            {kpis.comparison?.total_delta_pp != null && (
                              <span
                                className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                  kpis.comparison.total_delta_pp < 0
                                    ? "bg-red-50 text-[#B91C1C]"
                                    : "bg-emerald-50 text-[#064E3B]"
                                }`}
                              >
                                {formatDelta(kpis.comparison.total_delta_pp)} ({kpis.comparison.matched_pairs} pairs)
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11.5px] leading-snug text-[#475569]">
                            {topLostKeyword ? (
                              <>
                                Top loss:{" "}
                                <strong className="font-semibold text-[#0F172A]">{topLostKeyword.keyword}</strong>{" "}
                                (<span className="font-semibold text-[#B91C1C] tabular-nums">
                                  {formatDelta(topLostKeyword.visibility_change_pp!)}
                                </span>
                                ).
                              </>
                            ) : (
                              data.briefing.top_loss
                            )}
                          </p>
                        </>
                      ) : (
                        <p className="mt-1 text-xs text-[#475569]">Visibility unmeasured in selected scope.</p>
                      )}
                    </div>

                    <div className="px-3 py-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                        Stock availability
                      </div>
                      <div className="mt-1 flex flex-wrap items-baseline gap-2">
                        <span className="text-base font-semibold tabular-nums text-[#047857]">
                          {data.stock.observed_availability_pct !== null
                            ? `${data.stock.observed_availability_pct}% in stock`
                            : "Unmeasured"}
                        </span>
                        <span className="whitespace-nowrap rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#B91C1C]">
                          {activeOosCount} latest stockouts
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] leading-snug text-[#475569] tabular-nums">
                        {data.stock.issues.length} repeated stockout pairs. Verify stock before investigating placements.
                      </p>
                    </div>

                    <div className="px-3 py-2.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                        Competitor shift &amp; next action
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-snug text-[#0F172A]">
                        {(data.competitors.matched_slot_changes?.length ?? 0) > 0
                          ? `${data.competitors.matched_slot_changes?.length} matched slot examples`
                          : "No matched daily slot handovers"}
                        {topMover ? ` · ${topMover.brand} ${formatDelta(topMover.vis_gain)} for ${topMover.keyword} (window)` : ""}
                      </p>
                      <p className="mt-1 text-[11.5px] leading-snug text-[#064E3B]">
                        <strong className="font-semibold">Next:</strong>{" "}
                        {topAction ? topAction.recommended_action : "Monitor daily coverage and visibility."}
                      </p>
                    </div>
                  </div>
                </section>
              </section>

              {/* Primary Analytics Charts (Strict 60:40 Side-by-Side Desktop Grid) */}
              <section id="charts">
                <ChartsSection
                  data={data}
                  selectedStoreId={storeId}
                  onSelectStore={setStoreId}
                  selectedKeyword={keyword}
                  onSelectKeyword={setKeyword}
                />
              </section>

              {/* Expandable Matched Competitor Slot Evidence */}
              <section
                id="slot-changes"
                className="rounded-lg border border-[#E2E8E5] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <details>
                  <summary className="flex items-center justify-between text-xs font-semibold text-[#064E3B] hover:text-[#047857]">
                    <span>
                      Matched competitor slot changes ({data.competitors.matched_slot_changes?.length ?? 0} observed examples)
                    </span>
                    <span className="text-[11px] font-normal text-[#475569]">Click to inspect adjacent-day slot shifts</span>
                  </summary>
                  <p className="mt-2 text-xs text-[#475569]">
                    Compares the same store, keyword, and placement type across adjacent measured dates. Co-movement does
                    not establish causation without verifying dark-store inventory.
                  </p>
                  {(data.competitors.matched_slot_changes?.length ?? 0) === 0 ? (
                    <p className="empty text-xs">No matching slot handovers in this scope.</p>
                  ) : (
                    <div
                      className="mt-2.5 max-h-72 overflow-auto rounded-md border border-[#E2E8E5]"
                      tabIndex={0}
                      role="region"
                      aria-label="Matched competitor slot changes"
                    >
                      <table className="w-full min-w-[640px] text-left text-xs">
                        <thead className="sticky top-0 z-10 border-b border-[#E2E8E5] bg-[#F8FBFA] text-[11px] uppercase text-[#475569]">
                          <tr>
                            <th scope="col" className="whitespace-nowrap px-3 py-2">Store &amp; Keyword</th>
                            <th scope="col" className="whitespace-nowrap px-3 py-2">Dates</th>
                            <th scope="col" className="whitespace-nowrap px-3 py-2">Brand &amp; Gained Slots</th>
                            <th scope="col" className="whitespace-nowrap px-3 py-2 text-right">Peakfuel</th>
                            <th scope="col" className="whitespace-nowrap px-3 py-2 text-right">Comp. Organic</th>
                            <th scope="col" className="whitespace-nowrap px-3 py-2 text-right">Comp. Sponsored</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8E5]">
                          {data.competitors.matched_slot_changes?.map((row) => (
                            <tr key={`${row.store_id}-${row.keyword}-${row.brand}`} className="hover:bg-[#F5F8F7]">
                              <td className="px-3 py-2 font-medium text-[#0F172A]">
                                {row.store_id} · {row.store_name}, {row.city} · {row.keyword}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-[#475569] tabular-nums">
                                {row.previous_day} → {row.day}
                              </td>
                              <td className="px-3 py-2 text-[#0F172A]">
                                {row.brand} ·{" "}
                                {row.slots
                                  .map((slot) => `#${slot.position} ${slot.sponsored ? "Sponsored" : "Organic"}`)
                                  .join(", ")}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right font-medium text-[#B91C1C] tabular-nums">
                                {formatDelta(row.peakfuel_delta_pp)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right font-medium text-[#064E3B] tabular-nums">
                                {formatDelta(row.competitor_organic_delta_pp)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-right font-medium text-[#5B4694] tabular-nums">
                                {formatDelta(row.competitor_sponsored_delta_pp)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </details>
              </section>

              {/* Priority Action Center */}
              <section
                id="actions"
                className="rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E5] pb-2.5">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                      Priority Action Center
                    </h2>
                    <p className="text-[11px] text-[#475569]">Ranked by search volume × visibility impact</p>
                  </div>
                  {(data.priority_actions.length ?? 0) > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllActions((v) => !v)}
                      className="rounded-md border border-[#E2E8E5] px-2.5 py-1 text-[11px] font-medium text-[#064E3B] hover:bg-[#F5F8F7]"
                    >
                      {showAllActions ? "Show top 6" : `Show all ${data.priority_actions.length} actions`}
                    </button>
                  )}
                </div>

                {visibleActions.length === 0 ? (
                  <p className="empty text-xs">No urgent losses or active stockouts detected in this slice.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {visibleActions.map((a, i) => (
                      <div
                        key={`${a.keyword}-${a.scope}-${i}`}
                        className="flex flex-col justify-between rounded-lg border border-[#E2E8E5] bg-[#FAFDFB] p-3 text-xs"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold leading-snug text-[#0F172A]">{a.keyword}</span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                a.severity === "high"
                                  ? "border border-red-200 bg-red-50 text-[#B91C1C]"
                                  : "border border-amber-200 bg-amber-50 text-[#78350F]"
                              }`}
                            >
                              {a.severity === "high" ? "High" : "Medium"}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#475569]">{a.scope}</div>
                          <p className="mt-2 font-medium leading-snug text-[#064E3B]">→ {a.recommended_action}</p>
                        </div>

                        <details className="mt-2.5 border-t border-[#E2E8E5] pt-2 text-[11px] text-[#475569]">
                          <summary className="font-medium text-[#064E3B] hover:text-[#047857]">
                            Supporting evidence
                          </summary>
                          <p className="mt-1 leading-relaxed text-[#0F172A]">{a.evidence}</p>
                          <p className="mt-0.5 text-[10.5px] text-[#475569] tabular-nums">
                            Impact score: {a.impact_score} · Confidence: {a.confidence}
                          </p>
                        </details>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Keyword & Stock Intelligence Tables (Compact Paginated, Non-Overlapping Headers) */}
              <section id="tables" className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                {/* Keyword Intelligence */}
                <div className="flex min-w-0 flex-col justify-between rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                            Keyword Intelligence
                          </h2>
                          {keyword && (
                            <button
                              type="button"
                              onClick={() => setKeyword("")}
                              className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#064E3B]"
                            >
                              Active: {keyword} ×
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#475569]">Click any keyword to filter charts and stock</p>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
                        <input
                          value={kwSearch}
                          onChange={(e) => setKwSearch(e.target.value)}
                          placeholder="Search keywords..."
                          aria-label="Search keywords"
                          className="w-44 rounded-md border border-[#E2E8E5] py-1 pr-2.5 pl-8 text-xs text-[#0F172A] focus:border-[#059669]"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-md border border-[#E2E8E5]" role="region" aria-label="Keyword visibility results" tabIndex={0}>
                      <table className="w-full min-w-[430px] text-left text-xs">
                        <thead className="sticky top-0 z-10 border-b border-[#E2E8E5] bg-[#F8FBFA] text-[11px] uppercase text-[#475569]">
                          <tr>
                            <th scope="col" className="whitespace-nowrap px-2.5 py-2">Keyword</th>
                            <th
                              scope="col"
                              aria-sort={sortBy === "monthly_searches" ? (sortAsc ? "ascending" : "descending") : undefined}
                              className="whitespace-nowrap px-2 py-2 text-right"
                            >
                              <button
                                type="button"
                                onClick={() => toggleSort("monthly_searches")}
                                className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                              >
                                Vol/mo {renderSortIcon("monthly_searches")}
                              </button>
                            </th>
                            <th scope="col" className="whitespace-nowrap px-2 py-2 text-right">Organic</th>
                            <th
                              scope="col"
                              aria-sort={sortBy === "total_visibility" ? (sortAsc ? "ascending" : "descending") : undefined}
                              className="whitespace-nowrap px-2 py-2 text-right"
                            >
                              <button
                                type="button"
                                onClick={() => toggleSort("total_visibility")}
                                className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                              >
                                Total {renderSortIcon("total_visibility")}
                              </button>
                            </th>
                            <th
                              scope="col"
                              aria-sort={sortBy === "visibility_change_pp" ? (sortAsc ? "ascending" : "descending") : undefined}
                              className="whitespace-nowrap px-2 py-2 text-right"
                            >
                              <button
                                type="button"
                                onClick={() => toggleSort("visibility_change_pp")}
                                className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                              >
                                Change {renderSortIcon("visibility_change_pp")}
                              </button>
                            </th>
                            <th scope="col" className="whitespace-nowrap px-2.5 py-2">Top Comp.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8E5]">
                          {pagedKeywords.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-6 text-center text-[#475569]">
                                No keywords match “{kwSearch}”.
                              </td>
                            </tr>
                          )}
                          {pagedKeywords.map((k) => {
                            const selected = keyword === k.keyword;
                            return (
                              <tr
                                key={k.keyword}
                                className={`transition-colors even:bg-[#FAFDFB] hover:bg-emerald-50/40 ${
                                  selected ? "bg-emerald-50" : ""
                                }`}
                              >
                                <td className="px-2.5 py-2 font-medium text-[#0F172A]">
                                  <button
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => setKeyword(selected ? "" : k.keyword)}
                                    className="text-left font-medium text-[#064E3B] underline decoration-[#9bd3be] underline-offset-3 hover:text-[#047857]"
                                  >
                                    {k.keyword}
                                  </button>
                                </td>
                                <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-[#475569]">
                                  {k.monthly_searches.toLocaleString()}
                                </td>
                                <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-[#0F172A]">
                                  {k.organic_visibility.toFixed(2)}%
                                </td>
                                <td className="whitespace-nowrap px-2 py-2 text-right font-semibold tabular-nums text-[#0F172A]">
                                  {k.total_visibility.toFixed(2)}%
                                </td>
                                <td
                                  className={`whitespace-nowrap px-2 py-2 text-right font-semibold tabular-nums ${
                                    (k.visibility_change_pp ?? 0) < 0 ? "text-[#B91C1C]" : "text-[#064E3B]"
                                  }`}
                                >
                                  {k.visibility_change_pp !== null ? formatDelta(k.visibility_change_pp) : "—"}
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2 text-[#475569]">{k.top_competitor ?? "—"}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {sortedKeywords.length > 0 && (
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
                      <span>
                        Showing {(kwPage - 1) * TABLE_PAGE_SIZE + 1}–
                        {Math.min(kwPage * TABLE_PAGE_SIZE, sortedKeywords.length)} of {sortedKeywords.length}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setKwPage((p) => Math.max(1, p - 1))}
                          disabled={kwPage === 1}
                          aria-label="Previous keyword page"
                          className="inline-flex items-center rounded border border-[#E2E8E5] px-2 py-1 text-[#0F172A] hover:bg-[#F5F8F7]"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span>
                          Page {kwPage} of {kwTotalPages}
                        </span>
                        <button
                          type="button"
                          onClick={() => setKwPage((p) => Math.min(kwTotalPages, p + 1))}
                          disabled={kwPage === kwTotalPages}
                          aria-label="Next keyword page"
                          className="inline-flex items-center rounded border border-[#E2E8E5] px-2 py-1 text-[#0F172A] hover:bg-[#F5F8F7]"
                        >
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Stock Intelligence */}
                <div
                  id="stock"
                  className="flex min-w-0 flex-col justify-between rounded-lg border border-[#E2E8E5] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <PackageX className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                            Stock Intelligence
                          </h2>
                          {storeId && (
                            <button
                              type="button"
                              onClick={() => setStoreId("")}
                              className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#064E3B]"
                            >
                              Store: {storeId} ×
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#475569]">
                          Out-of-stock SKUs first · {data.stock.stock_conflicts_excluded} conflicts excluded
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <select
                          aria-label="Sort stock issues"
                          value={stockSort}
                          onChange={(event) => setStockSort(event.target.value === "availability" ? "availability" : "streak")}
                          className="rounded-md border border-[#E2E8E5] bg-white px-2 py-1 text-xs"
                        >
                          <option value="streak">Longest streak</option>
                          <option value="availability">Lowest availability</option>
                        </select>
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
                          <input
                            value={stockSearch}
                            onChange={(e) => setStockSearch(e.target.value)}
                            placeholder="Search product or store..."
                            aria-label="Search stock issues"
                            className="w-44 rounded-md border border-[#E2E8E5] py-1 pr-2.5 pl-8 text-xs text-[#0F172A] focus:border-[#059669]"
                          />
                        </div>
                      </div>
                    </div>

                    {data.stock.observed_availability_pct != null && (
                      <div className="mb-3 rounded-md border border-[#E2E8E5] bg-[#F5F8F7] px-3 py-2 text-[11px] text-[#475569]">
                        <div className="flex justify-between gap-2">
                          <span>Search-observed in-stock rate</span>
                          <strong className="font-semibold text-[#064E3B] tabular-nums">
                            {data.stock.observed_availability_pct}%
                          </strong>
                        </div>
                        <div
                          role="progressbar"
                          aria-label="Search-observed availability"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={data.stock.observed_availability_pct}
                          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-red-100"
                        >
                          <div
                            className="h-full bg-[#059669]"
                            style={{ width: `${Math.min(100, data.stock.observed_availability_pct)}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[10.5px] text-[#475569] tabular-nums">
                          {data.stock.clean_observations.toLocaleString()} validated product-store-day observations
                        </div>
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-md border border-[#E2E8E5]" role="region" aria-label="Stock availability results" tabIndex={0}>
                      <table className="w-full min-w-[430px] text-left text-xs">
                        <thead className="sticky top-0 z-10 border-b border-[#E2E8E5] bg-[#F8FBFA] text-[11px] uppercase text-[#475569]">
                          <tr>
                            <th scope="col" className="whitespace-nowrap px-2.5 py-2">Product</th>
                            <th scope="col" className="whitespace-nowrap px-2 py-2">Store</th>
                            <th scope="col" className="whitespace-nowrap px-2 py-2 text-right">Availability</th>
                            <th scope="col" className="whitespace-nowrap px-2 py-2 text-right">Streak</th>
                            <th scope="col" className="whitespace-nowrap px-2.5 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8E5]">
                          {pagedStock.map((s) => {
                            const availPct = Number((100 - s.oos_rate_pct).toFixed(2));
                            const isOos = s.latest_status === "out_of_stock";
                            return (
                              <tr
                                key={`${s.product_id}-${s.store_id}`}
                                className="transition-colors even:bg-[#FAFDFB] hover:bg-emerald-50/40"
                              >
                                <td className="px-2.5 py-2 font-medium text-[#0F172A]" >
                                  {s.title}
                                </td>
                                <td className="whitespace-nowrap px-2 py-2 text-[#475569]">
                                  {s.store_id} · {s.store_name}
                                </td>
                                <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">
                                  <div className="inline-flex items-center gap-1.5">
                                    <div className="h-1.5 w-8 overflow-hidden rounded-full bg-red-100 xl:w-11" aria-hidden="true">
                                      <div className="h-full bg-[#059669]" style={{ width: `${availPct}%` }} />
                                    </div>
                                    <span className="font-medium text-[#0F172A]">{availPct}%</span>
                                  </div>
                                </td>
                                <td className="whitespace-nowrap px-2 py-2 text-right font-medium text-[#475569] tabular-nums">
                                  {s.consecutive_oos_days_at_end}d
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2">
                                  <span
                                    className={`inline-block rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
                                      isOos
                                        ? "border border-red-200 bg-red-50 text-[#B91C1C]"
                                        : "border border-emerald-200 bg-emerald-50 text-[#064E3B]"
                                    }`}
                                  >
                                    {isOos ? "Out of stock" : "In stock"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                          {pagedStock.length === 0 && (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-[#475569]">
                                No repeated out-of-stock issues match the current filters.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {filteredStock.length > 0 && (
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
                      <span>
                        Showing {(stockPage - 1) * TABLE_PAGE_SIZE + 1}–
                        {Math.min(stockPage * TABLE_PAGE_SIZE, filteredStock.length)} of {filteredStock.length}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStockPage((p) => Math.max(1, p - 1))}
                          disabled={stockPage === 1}
                          aria-label="Previous stock page"
                          className="inline-flex items-center rounded border border-[#E2E8E5] px-2 py-1 text-[#0F172A] hover:bg-[#F5F8F7]"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span>
                          Page {stockPage} of {stockTotalPages}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStockPage((p) => Math.min(stockTotalPages, p + 1))}
                          disabled={stockPage === stockTotalPages}
                          aria-label="Next stock page"
                          className="inline-flex items-center rounded border border-[#E2E8E5] px-2 py-1 text-[#0F172A] hover:bg-[#F5F8F7]"
                        >
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {askMounted && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}
    </div>
  );
}
