export type ExecutivePortfolioScope = "all" | "active" | "completed";

export type ExecutiveFilters = {
  portfolio: ExecutivePortfolioScope;
  search: string;
  status: string;
  lead: string;
  priority: string;
  health: string;
  funder_partner: string;
  period_start: string;
  period_end: string;
};

export type ExecutiveFinancialSummary = {
  currency: string;
  approved: number | string;
  actual_spend: number | string;
  remaining: number | string;
  utilisation_pct: number | string;
  commitments: number | string | null;
  forecast_expenditure: number | string | null;
  funds_received: number | string | null;
  funding_balance: number | string | null;
  budget_variance: number | string | null;
  forecast_end_balance: number | string | null;
};

export type ExecutivePortfolioProject = {
  id: string;
  code: string;
  name: string;
  description: string;
  status: string;
  health: string;
  priority: string | null;
  project_lead_id: string;
  project_lead_name: string;
  funder_partner: string | null;
  department: string | null;
  start_date: string;
  end_date: string;
  currency: string;
  approved: number | string;
  actual_spend: number | string;
  remaining: number | string;
  utilisation_pct: number | string;
  delivery_progress_pct: number | string;
  milestones_due: number;
  milestones_overdue: number;
  updated_at: string;
};

export type ExecutiveOverview = {
  portfolio: { total: number; active: number; completed: number; on_hold: number };
  delivery_progress: { progress_pct: number | string; total_tasks: number; aggregation: string };
  milestone_performance: {
    period_start: string;
    period_end: string;
    due_in_period: number;
    completed_on_time: number;
    overdue: number;
    completion_rate_pct: number | string;
  };
  risks: { total: number; open: number; high_likelihood: number; high_impact: number; high_severity: number };
  requiring_attention: number;
  management_attention: { total: number; intervention_required: number; critical: number; attention: number };
  financial_summary: ExecutiveFinancialSummary[];
  top_at_risk_projects: Array<{
    id: string;
    code: string;
    name: string;
    health: string;
    project_lead_name: string;
    status: string;
    updated_at: string;
    flag_reasons: string[];
  }>;
};

export type ExecutiveAttentionAlert = {
  id: string;
  rule_type: "approaching_end_date" | "overdue_milestone" | "budget_exceeded" | "stale_update" | "critical_risk";
  severity: "critical" | "attention";
  what_happened: string;
  project_id: string;
  project_code: string;
  project_name: string;
  why_it_matters: string;
  responsible_person: string;
  required_action: string;
  intervention_required: boolean;
  detected_at: string;
  last_updated: string;
};

export type ExecutiveAttentionResponse = {
  items: ExecutiveAttentionAlert[];
  total: number;
  thresholds: { end_date_days: number; low_progress_pct: number | string; stale_days: number };
  unsupported_rule_types: Array<{ rule_type: string; reason: string }>;
};

export type ExecutivePortfolioResponse = {
  items: ExecutivePortfolioProject[];
  page: number;
  page_size: number;
  total: number;
};

export type ExecutiveProjectDetail = {
  project: ExecutivePortfolioProject;
  phases: Array<{
    id: string;
    name: string;
    status: string;
    start_date: string | null;
    end_date: string | null;
    budget_allocated: number | string;
    budget_spent: number | string;
    total_tasks: number;
    completed_tasks: number;
    progress_pct: number | string;
  }>;
  milestones: Array<{
    id: string;
    name: string;
    target_date: string | null;
    actual_date: string | null;
    status: string;
    phase_id: string | null;
    is_overdue: boolean;
    is_upcoming: boolean;
  }>;
  risks: Array<{
    id: string;
    item_type: string;
    title: string;
    likelihood: string;
    impact: string;
    status: string;
    mitigation: string | null;
    owner_id: string | null;
    owner_name: string | null;
    updated_at: string;
  }>;
  financial_summary: ExecutiveFinancialSummary;
  workspace: { path: string; project_id: string };
};
