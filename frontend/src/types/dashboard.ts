export interface StoreMeta {
  store_id: string;
  name: string;
  city: string;
}

export interface KeywordMeta {
  keyword_id: number;
  keyword: string;
  monthly_searches: number;
}

export interface DashboardSummary {
  reporting_date: string | null;
  date_range: [string | null, string | null];
  metadata: {
    stores: StoreMeta[];
    keywords: KeywordMeta[];
    days: string[];
    cities: string[];
    brand: string;
  };
  quality: {
    quality_state: string;
    total_expected_tasks: number;
    first_screen_measured: number;
    full_search_completed: number;
    partial_searches: number;
    failed_searches: number;
    quarantined_responses: number;
    legitimate_empty_searches: number;
    unweighted_first_screen_coverage_pct: number;
    unweighted_full_coverage_pct: number;
    weighted_first_screen_coverage_pct: number;
    crawl_stats: {
      requests_attempted: number;
      pages_validated: number;
      retries: number;
      rate_limits: number;
    };
    by_failure_reason: Array<{
      issue_type: string;
      severity: string;
      count: number;
      days: string;
      stores: string;
    }>;
  };
  briefing: {
    latest_measured_day?: {
      day: string;
      total_visibility: number;
      organic_visibility: number;
      sponsored_visibility: number;
      coverage_pct: number;
      previous_day: string;
      comparison: {
        matched_pairs: number;
        period_a_total: number;
        period_b_total: number;
        total_delta_pp: number;
      } | null;
    } | null;
    headline: string;
    movement: string;
    top_loss: string;
    stock_note: string;
    caveat: string;
  };
  kpis: {
    total_visibility: number | null;
    organic_visibility: number | null;
    sponsored_visibility: number | null;
    ad_dependency_pct: number | null;
    eligible_observations: number;
    expected_observations: number;
    unweighted_coverage_pct: number;
    weighted_coverage_pct: number;
    observed_stock_availability_pct: number | null;
    comparison: {
      matched_pairs: number;
      total_delta_pp: number | null;
      organic_delta_pp: number | null;
      sponsored_delta_pp: number | null;
    } | null;
  };
  trends: Array<{
    day: string;
    total_visibility: number | null;
    organic_visibility: number | null;
    sponsored_visibility: number | null;
    unweighted_coverage_pct: number;
    weighted_coverage_pct: number;
  }>;
  priority_actions: Array<{
    severity: string;
    impact_score: number;
    keyword: string;
    scope: string;
    change_pp: number | null;
    evidence: string;
    recommended_action: string;
    confidence: string;
  }>;
  keywords: Array<{
    keyword: string;
    monthly_searches: number;
    organic_visibility: number;
    sponsored_visibility: number;
    total_visibility: number;
    visibility_change_pp: number | null;
    top_competitor: string | null;
    observations: number;
  }>;
  competitors: {
    matched_slot_changes?: Array<{
      brand: string;
      store_id: string;
      store_name: string;
      city: string;
      keyword: string;
      day: string;
      previous_day: string;
      slots: Array<{ position: number; sponsored: boolean }>;
      peakfuel_delta_pp: number;
      peakfuel_organic_delta_pp: number;
      peakfuel_sponsored_delta_pp: number;
      competitor_organic_delta_pp: number;
      competitor_sponsored_delta_pp: number;
    }>;
    brands: Array<{
      brand: string;
      organic_visibility: number;
      sponsored_visibility: number;
      total_visibility: number;
    }>;
    movers: Array<{
      brand: string;
      city: string;
      keyword: string;
      monthly_searches: number;
      early_vis_avg?: number;
      late_vis_avg?: number;
      vis_gain: number;
    }>;
  };
  stock: {
    label: string;
    observed_availability_pct: number | null;
    oos_rate_pct: number | null;
    clean_observations: number;
    stock_conflicts_excluded: number;
    issues: Array<{
      product_id: string;
      title: string;
      store_id: string;
      store_name: string;
      city: string;
      observed_days: number;
      missing_days_in_span?: number;
      oos_days: number;
      oos_rate_pct: number;
      first_oos_day: string;
      consecutive_oos_days_at_end: number;
      latest_status: string;
    }>;
  };
  stores: Array<{
    store_id: string;
    name: string;
    city: string;
    organic_visibility: number | null;
    sponsored_visibility: number | null;
    total_visibility: number | null;
    observations: number;
  }>;
}

export interface AskResponse {
  answer: string;
  provider: string;
  model: string;
  grounded: boolean;
  interpreted_date_range: [string | null, string | null];
  tool_traces: Array<{
    tool: string;
    arguments: Record<string, unknown>;
    result: unknown;
  }>;
  limitations: string[];
  error?: string | null;
}
