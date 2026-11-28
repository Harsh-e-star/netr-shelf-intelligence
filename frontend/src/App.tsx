import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Bot,
  Database,
  LayoutDashboard,
  LineChart as TrendIcon,
  Layers3,
  SlidersHorizontal,
  MapPin,
  PackageX,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
const AskDrawer = lazy(() => import("./components/AskDrawer"));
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
  const [askOpen, setAskOpen] = useState(false);
  const [askUsed, setAskUsed] = useState(false);
  useEffect(() => { if (askOpen) setAskUsed(true); }, [askOpen]);
  const [retry, setRetry] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [keywordQuery, setKeywordQuery] = useState("");
  const [stockQuery, setStockQuery] = useState("");
  const [stockPage, setStockPage] = useState(0);
  const [qualityOpen, setQualityOpen] = useState(false);

  const [sortBy, setSortBy] = useState<SortField>("monthly_searches");
  const [sortAsc, setSortAsc] = useState(false);

  function focusFilter(label: string) {
    setFiltersOpen(true);
    requestAnimationFrame(() => document.getElementById(`filter-${label}`)?.focus());
  }

  const filterCount = [startDay, endDay, city, storeId, keyword].filter(Boolean).length;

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
    setError(null);
    setStockPage(0);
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
  }, [startDay, endDay, city, storeId, keyword, retry]);

  const sortedKeywords = useMemo(() => {
    if (!data?.keywords) return [];
    const copy = data.keywords.filter((row) => row.keyword.includes(keywordQuery.trim().toLowerCase()));
    copy.sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av == null) return bv == null ? 0 : 1;
      if (bv == null) return -1;
      return sortAsc ? av - bv : bv - av;
    });
    return copy;
  }, [data?.keywords, keywordQuery, sortBy, sortAsc]);

  function toggleSort(field: SortField) {
    if (sortBy === field) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(field);
      setSortAsc(field === "visibility_change_pp");
    }
  }

  const kpis = data?.kpis;
  const quality = data?.quality;
  const meta = data?.metadata;
  const hasTrendData = data?.trends.some((point) => point.total_visibility != null);
  const topVisibilityAction = data?.priority_actions.find((action) => action.change_pp != null);
  const lastDay = meta?.days[meta.days.length - 1];
  const visibleStock = data?.stock.issues.filter((issue) =>
    [issue.title, issue.store_name, issue.store_id, issue.city, issue.product_id]
      .some((value) => value.toLowerCase().includes(stockQuery.trim().toLowerCase()))
  ) ?? [];

  function showQuality() {
    setQualityOpen(true);
    window.location.hash = "quality";
    document.getElementById("quality")?.focus();
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#main">Skip to dashboard</a>
      <aside className="rail">
        <div className="wordmark"><span><Layers3 size={19} /></span><div>Netr <small>Shelf Intelligence</small></div></div>
        <div className="workspace-label"><span className="brand-symbol">P</span><div>Peakfuel<small>QuickShelf workspace</small></div></div>
        <nav aria-label="Dashboard sections">
          <a href="#main"><LayoutDashboard size={17} /> Overview</a>
          <a href="#visibility"><TrendIcon size={17} /> Visibility</a>
          <a href="#keywords"><SlidersHorizontal size={17} /> Keywords</a>
          <a href="#stock"><PackageX size={17} /> Stock</a>
          <a href="#stores"><MapPin size={17} /> Stores</a>
          <a href="#quality" onClick={() => setQualityOpen(true)}><Database size={17} /> Data quality</a>
        </nav>
      </aside>

      <main id="main" className="dashboard" tabIndex={-1}>
        <header className="dashboard-header">
          <div>
            <p className="report-date">QuickShelf · {data?.reporting_date ? `Data through ${formatDay(data.reporting_date)}` : "Reporting dashboard"}</p>
            <h1>Shelf overview</h1>
          </div>
          <button className="primary-control" onClick={() => setAskOpen(true)}>
            <Bot size={18} /> Ask AI Analyst <kbd className="hidden sm:inline">⌘ / Ctrl K</kbd>
          </button>
        </header>
        <div>
          <button className="secondary-control mobile-filter-toggle" aria-expanded={filtersOpen} aria-controls="report-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal size={16} /> Filters {filterCount > 0 && <span>· {filterCount} active</span>}
          </button>
          <section id="report-filters" className={`toolbar ${filtersOpen ? "" : "mobile-collapsed"}`} aria-label="Report filters">
          <label><span id="label-from">From</span>
            <select aria-labelledby="label-from" value={startDay} onChange={(e) => setStartDay(e.target.value)} disabled={!meta}>
              <option value="">{meta?.days[0] ? formatDay(meta.days[0]) : "Start of data"}</option>
              {meta?.days.filter((day) => !endDay || day <= endDay).map((day) => <option key={day} value={day}>{formatDay(day)}</option>)}
            </select>
          </label>
          <label><span id="label-to">To</span>
            <select aria-labelledby="label-to" value={endDay} onChange={(e) => setEndDay(e.target.value)} disabled={!meta}>
              <option value="">{lastDay ? formatDay(lastDay) : "End of data"}</option>
              {meta?.days.filter((day) => !startDay || day >= startDay).map((day) => <option key={day} value={day}>{formatDay(day)}</option>)}
            </select>
          </label>
          <label><span id="label-city">City</span>
            <select aria-labelledby="label-city" value={city} onChange={(e) => { setCity(e.target.value); setStoreId(""); }} disabled={!meta}>
              <option value="">All cities</option>
              {meta?.cities.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label><span id="label-store">Store</span>
            <select aria-labelledby="label-store" id="filter-store" value={storeId} onChange={(e) => setStoreId(e.target.value)} disabled={!meta}>
              <option value="">All stores</option>
              {meta?.stores.filter((store) => !city || store.city === city).map((store) =>
                <option key={store.store_id} value={store.store_id}>{store.name}</option>
              )}
            </select>
          </label>
          <label><span id="label-keyword">Keyword</span>
            <select aria-labelledby="label-keyword" id="filter-keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} disabled={!meta}>
              <option value="">All keywords</option>
              {meta?.keywords.map((row) => <option key={row.keyword}>{row.keyword}</option>)}
            </select>
          </label>
          {filterCount > 0 && <button className="secondary-control reset" onClick={resetFilters}><RotateCcw size={14} /> Reset</button>}
          </section>
        </div>
        <span className="sr-only" role="status">{loading ? "Updating dashboard" : ""}</span>
        {error && <section className="panel error-panel" role="alert">
          <AlertTriangle size={20} /> Unable to load this reporting window ({error}).
          <button className="secondary-control" onClick={() => setRetry((value) => value + 1)}>Retry</button>
        </section>}
        {loading && !error && <div className="loading-panel panel" aria-hidden="true"><span /><span /><span /></div>}
        {!loading && !error && data && (
          <>
            <section className="briefing" aria-labelledby="briefing-title">
              <div className="briefing-top">
                <div>
                  <p className="section-label">Morning briefing</p>
                  <h2 id="briefing-title">{briefingHeading(kpis?.comparison?.total_delta_pp)}</h2>
                  <p>{data.briefing.headline}</p>
                </div>
                <button onClick={showQuality} className="quality-control">
                  <Database size={16} /> {kpis?.unweighted_coverage_pct}% first screen in scope
                </button>
              </div>
              <div className="briefing-evidence">
                <div><a href="#stock">Stock availability →</a><p>{data.briefing.stock_note}</p></div>
                <div><a href="#keywords">Visibility and competitors →</a><p>{topVisibilityAction?.evidence ?? "No major visibility losses in this scope."}</p></div>
                <div><a href="#quality" onClick={() => setQualityOpen(true)}>Crawl-wide measurement →</a><p>{quality?.partial_searches ?? 0} partial searches · {quality?.unweighted_full_coverage_pct}% full-search coverage</p></div>
              </div>
            </section>

            {kpis && <section aria-label="Key performance indicators" className="metric-grid">
              <Metric label="Weighted visibility" value={kpis.total_visibility} note={comparison(kpis.comparison?.total_delta_pp)} change={kpis.comparison?.total_delta_pp} definition="Share of first-screen rank weight, aggregated by monthly search volume." />
              <Metric label="Organic visibility" value={kpis.organic_visibility} note={comparison(kpis.comparison?.organic_delta_pp)} change={kpis.comparison?.organic_delta_pp} definition="First-screen visibility earned from unpaid placements." />
              <Metric label="Sponsored visibility" value={kpis.sponsored_visibility} note={comparison(kpis.comparison?.sponsored_delta_pp)} change={kpis.comparison?.sponsored_delta_pp} definition="First-screen visibility earned from paid placements." />
              <Metric label="Ad dependency" value={kpis.ad_dependency_pct} note="Share of brand visibility" definition="Sponsored visibility divided by total brand visibility." />
              <Metric label="Observed stock" value={kpis.observed_stock_availability_pct} note={`${data.stock.issues.length} repeated stock issues`} definition="Search-observed availability after excluding conflicting product, store and day observations." />
              <Metric label="Weighted coverage" value={kpis.weighted_coverage_pct} note={`${kpis.eligible_observations.toLocaleString()} / ${kpis.expected_observations.toLocaleString()} measured`} definition="Share of expected first screens measured, weighted by monthly search volume." />
            </section>}

            <section className="panel actions-panel" aria-labelledby="actions-title">
              <div className="panel-heading"><h2 id="actions-title">Priority actions</h2><p>{data.briefing.movement}</p></div>
              {data.priority_actions.length === 0 && <p className="empty">No priority actions in this reporting scope.</p>}
              <div className="actions-list">
                {data.priority_actions.slice(0, 3).map((action) => <Action key={`${action.keyword}-${action.scope}`} action={action} />)}
              </div>
              {data.priority_actions.length > 3 && <details>
                <summary>Show {data.priority_actions.length - 3} more actions</summary>
                <div className="actions-list">
                  {data.priority_actions.slice(3).map((action) => <Action key={`${action.keyword}-${action.scope}`} action={action} />)}
                </div>
              </details>}
            </section>

            {/* Charts Row */}
            <section id="visibility" aria-label="Visibility analytics" className="analysis-grid">
              <div className="rounded-lg border border-[#e2ebe6] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                      Daily visibility
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Organic and sponsored first-screen visibility by day. Gaps indicate unmeasured data.
                    </p>
                  </div>
                </div>
                <div className="chart-area" role="region" aria-label="Daily organic and sponsored visibility">
                  {hasTrendData ? <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.trends} accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2ebe8" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={(v) => String(v).slice(5)} />
                      <YAxis domain={[0, "auto"]} tick={{ fontSize: 11, fill: "#64748b" }} unit="%" width={40} />
                      <Tooltip
                        contentStyle={{
                          fontSize: "12px",
                          borderRadius: "6px",
                          border: "1px solid #d1e2d9",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line
                        type="monotone"
                        dataKey="organic_visibility"
                        name="Organic %"
                        stroke="#087050"
                        strokeWidth={2.2}
                        dot={{ r: 2.5 }}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="sponsored_visibility"
                        name="Sponsored %"
                        stroke="#75569f"
                        strokeDasharray="4 4"
                        strokeWidth={2}
                        dot={{ r: 2 }}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer> : <p className="empty">No measured first-screen visibility in this reporting window.</p>}
                </div>
              </div>

              <div className="rounded-lg border border-[#e2ebe6] bg-white p-4 shadow-2xs">
                <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-900">
                  Brand comparison
                </h2>
                <p className="mb-3 text-[11px] text-slate-500">First-screen visibility by placement type</p>
                <div className="chart-area" role="region" aria-label="Organic and sponsored visibility by brand">
                  {data.competitors.brands.length ? <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.competitors.brands} layout="vertical" accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2ebe8" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} unit="%" />
                      <YAxis dataKey="brand" type="category" width={76} tick={{ fontSize: 11, fill: "#334155" }} />
                      <Tooltip contentStyle={{ fontSize: "12px", borderRadius: "6px", border: "1px solid #d1e2d9" }} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="organic_visibility" name="Organic %" stackId="a" fill="#087050" isAnimationActive={false} />
                      <Bar dataKey="sponsored_visibility" name="Sponsored %" stackId="a" fill="#75569f" isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer> : <p className="empty">No brand visibility measured in this reporting window.</p>}
                </div>
              </div>
            </section>

            {data.competitors.movers.length > 0 && <section className="panel" aria-labelledby="movers-title">
              <div className="panel-heading"><h2 id="movers-title">Competitor gains</h2><p>Visibility gains ranked by change × monthly search volume.</p></div>
              <div className="actions-list">
                {data.competitors.movers.slice(0, 3).map((row) => (
                  <article className="action" key={`${row.brand}-${row.city}-${row.keyword}`}>
                    <strong>{row.brand} <span className="positive">{signed(row.vis_gain)} pp</span></strong>
                    <button className="text-control" onClick={() => { setKeyword(row.keyword); setCity(row.city); setStoreId(""); focusFilter("keyword"); }}>{row.keyword} · {row.city}</button>
                  </article>
                ))}
              </div>
            </section>}

            {/* Keyword Intelligence & Stock Intelligence */}
            <section aria-label="Keyword and inventory analysis" className="investigation-grid">
              <div id="keywords" className="panel">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                      Keyword Intelligence
                    </h2>
                    <p className="text-[11px] text-slate-500">Select a keyword to filter the dashboard</p>
                  </div>
                  <input className="table-search" type="search" aria-label="Search keyword table" placeholder="Find a keyword" value={keywordQuery} onChange={(e) => setKeywordQuery(e.target.value)} />
                </div>
                <div className="table-scroll" tabIndex={0} role="region" aria-label="Keyword performance table">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <tr>
                        <th className="py-1.5">Keyword</th>
                        <th aria-sort={sortBy === "monthly_searches" ? sortAsc ? "ascending" : "descending" : undefined} className="py-1.5 text-right">
                          <button className="sort-control" onClick={() => toggleSort("monthly_searches")} >
                            Searches/mo <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-1.5 text-right">Organic</th>
                        <th aria-sort={sortBy === "total_visibility" ? sortAsc ? "ascending" : "descending" : undefined} className="py-1.5 text-right">
                          <button className="sort-control" onClick={() => toggleSort("total_visibility")} >
                            Total <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th aria-sort={sortBy === "visibility_change_pp" ? sortAsc ? "ascending" : "descending" : undefined} className="py-1.5 text-right">
                          <button className="sort-control" onClick={() => toggleSort("visibility_change_pp")} >
                            Change <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-1.5 pl-3">Top competitor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedKeywords.length === 0 && <tr><td colSpan={6} className="empty">No keywords match this view.</td></tr>}
                      {sortedKeywords.map((k) => (
                        <tr key={k.keyword}>
                          <td><button className="text-control" aria-pressed={keyword === k.keyword} onClick={() => { setKeyword(keyword === k.keyword ? "" : k.keyword); focusFilter("keyword"); }}>{k.keyword}</button></td>
                          <td className="py-1.5 text-right tabular-nums text-slate-600">
                            {k.monthly_searches.toLocaleString()}
                          </td>
                          <td className="py-1.5 text-right tabular-nums">{percent(k.organic_visibility)}</td>
                          <td className="py-1.5 text-right tabular-nums font-medium">{percent(k.total_visibility)}</td>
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

              <div id="stock" className="panel">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <PackageX className="h-4 w-4 text-red-600" />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                      Search-observed stock
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {data.stock.stock_conflicts_excluded} conflicts excluded
                  </span>
                </div>
                <input className="table-search mb-3" type="search" aria-label="Search stock issues" placeholder="Find product or store" value={stockQuery} onChange={(e) => { setStockQuery(e.target.value); setStockPage(0); }} />
                <div className="table-scroll" tabIndex={0} role="region" aria-label="Stock issues table">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <tr>
                        <th className="py-1.5">Product</th>
                        <th className="py-1.5">Store</th>
                        <th className="py-1.5 text-right">OOS Days</th>
                        <th className="py-1.5 text-right">Streak</th>
                        <th className="py-1.5 pl-3">Latest</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleStock.slice(stockPage * 8, stockPage * 8 + 8).map((s) => (
                        <tr key={`${s.product_id}-${s.store_id}`} className="border-b border-slate-100 last:border-none">
                          <td className="py-1.5 font-medium text-slate-900">
                            {s.title} <span className="text-slate-600">({s.product_id})</span>
                          </td>
                          <td className="py-1.5 text-slate-600">
                            {s.store_id} · {s.store_name}
                          </td>
                          <td className="py-1.5 text-right tabular-nums font-medium text-red-700">
                            {s.oos_days}/{s.observed_days}
                          </td>
                          <td className="py-1.5 text-right tabular-nums text-slate-600">
                            {s.consecutive_oos_days_at_end}d
                          </td>
                          <td className="py-1.5 pl-3">
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                s.latest_status === "out_of_stock"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              }`}
                            >
                              {s.latest_status === "out_of_stock" ? "Out of stock" : s.latest_status === "in_stock" ? "In stock" : "Unknown"}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {visibleStock.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-600">
                            No repeated stock issues match this view.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {visibleStock.length > 8 && <div className="pager">
                  <button className="secondary-control" disabled={stockPage === 0} onClick={() => setStockPage(stockPage - 1)}>Previous</button>
                  <span>{stockPage * 8 + 1}–{Math.min(stockPage * 8 + 8, visibleStock.length)} of {visibleStock.length}</span>
                  <button className="secondary-control" disabled={(stockPage + 1) * 8 >= visibleStock.length} onClick={() => setStockPage(stockPage + 1)}>Next</button>
                </div>}
              </div>
            </section>

            {/* Geographic & Store Breakdown */}
            <section id="stores" className="panel">
              <div className="mb-3 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-emerald-700" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                  Geographic &amp; Store Visibility
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {data.stores.map((st) => (
                  <button
                    key={st.store_id}
                    aria-pressed={storeId === st.store_id}
                    onClick={() => { setStoreId(storeId === st.store_id ? "" : st.store_id); focusFilter("store"); }}
                    className={`rounded-md border p-2.5 text-left text-xs transition-colors ${
                      storeId === st.store_id
                        ? "border-emerald-600 bg-emerald-50/60"
                        : "border-slate-200 bg-white hover:border-emerald-400"
                    }`}
                  >
                    <div className="font-semibold text-slate-900">
                      {st.store_id} · {st.name}
                    </div>
                    <div className="text-[11px] text-slate-500">{st.city}</div>
                    <div className="mt-1.5 text-sm font-bold tabular-nums text-[#064e3b]">
                      {st.total_visibility !== null ? `${st.total_visibility}%` : "Unmeasured"}
                    </div>
                    <div className="text-[11px] tabular-nums text-slate-500">
                      Organic {percent(st.organic_visibility)} · Sponsored {percent(st.sponsored_visibility)}
                    </div>
                  </button>
                ))}
              </div>
            </section>
            {quality && <section id="quality" className="panel quality-panel" tabIndex={-1}>
              <div className="panel-heading"><h2><ShieldAlert size={18} /> Data quality</h2><p>All QuickShelf crawl tasks. {data.briefing.caveat}</p></div>
              <dl className="quality-grid">
                <div><dt>First-screen coverage</dt><dd>{quality.unweighted_first_screen_coverage_pct}%</dd></div>
                <div><dt>Full-search coverage</dt><dd>{quality.unweighted_full_coverage_pct}%</dd></div>
                <div><dt>Complete searches</dt><dd>{quality.full_search_completed.toLocaleString()}</dd></div>
                <div><dt>Partial searches</dt><dd>{quality.partial_searches}</dd></div>
                <div><dt>Verified empty searches</dt><dd>{quality.legitimate_empty_searches}</dd></div>
                <div><dt>Failed searches</dt><dd>{quality.failed_searches}</dd></div>
                <div><dt>Unmeasured first screens</dt><dd>{quality.total_expected_tasks - quality.first_screen_measured}</dd></div>
                <div><dt>Quarantined responses</dt><dd>{quality.quarantined_responses}</dd></div>
              </dl>
              <details open={qualityOpen} onToggle={(event) => setQualityOpen(event.currentTarget.open)}>
                <summary>Crawler diagnostics</summary>
                <p>{quality.crawl_stats.pages_validated.toLocaleString()} validated pages · {quality.crawl_stats.retries} retries · {quality.crawl_stats.rate_limits} rate limits</p>
                {quality.by_failure_reason.map((issue) => <p key={`${issue.issue_type}-${issue.severity}`}>{issue.issue_type.replace(/_/g, " ")} · {issue.count} · {issue.days} · {issue.stores}</p>)}
              </details>
            </section>}
          </>
        )}
      </main>

      {(askUsed || askOpen) && <Suspense fallback={askOpen ? <p className="analyst-loading" role="status">Opening AI analyst…</p> : null}>
        <AskDrawer
          open={askOpen}
          onClose={() => setAskOpen(false)}
          filters={{
            reportingDate: endDay || lastDay || null,
            startDay,
            endDay,
            city,
            storeId,
            keyword,
          }}
        />
      </Suspense>}
    </div>
  );
}

function formatDay(day: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(day));
}

function percent(value?: number | null) {
  return value == null ? "Unmeasured" : `${value}%`;
}

function signed(value: number) {
  return `${value > 0 ? "+" : ""}${value}`;
}

function comparison(value?: number | null) {
  return value == null ? "No matched comparison" : `${signed(value)} pp · matched periods`;
}

function briefingHeading(change?: number | null) {
  if (change == null) return "Visibility and stock at a glance";
  if (change === 0) return "Visibility held steady";
  return `Visibility ${change < 0 ? "fell" : "rose"} ${Math.abs(change)} pp`;
}

function Metric({ label, value, note, change, definition }: {
  label: string;
  value: number | null;
  note: string;
  change?: number | null;
  definition: string;
}) {
  return (
    <article className="metric">
      <details className="metric-help"><summary aria-label={`About ${label.toLowerCase()}`}>?</summary><p>{definition}</p></details>
      <h2>{label}</h2>
      <strong>{percent(value)}</strong>
      <p className={change == null || change === 0 ? "" : change < 0 ? "negative" : "positive"}>{note}</p>
    </article>
  );
}

function Action({ action }: { action: DashboardSummary["priority_actions"][number] }) {
  return (
    <article className="action">
      <div><span className={`priority priority-${action.severity}`}>{action.severity} priority</span> <span className="action-scope">{action.scope}</span></div>
      <strong>{action.keyword}</strong>
      <p>{action.evidence}</p>
      <p><b>Next step</b> · {action.recommended_action}</p>
    </article>
  );
}
