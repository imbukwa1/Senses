import { Download, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useExecutiveAttentionQuery, useExecutiveOverviewQuery, useExecutivePortfolioQuery } from "@/features/executive/hooks";
import { ApiError } from "@/features/auth/api";
import { userFacingErrorMessage } from "@/lib/api-errors";

import type { ExecutiveAttentionAlert, ExecutiveFilters, ExecutiveFinancialSummary, ExecutivePortfolioProject, ExecutivePortfolioScope } from "@/features/executive/types";

const initialFilters: ExecutiveFilters = { portfolio: "all", search: "", status: "", lead: "", priority: "", health: "", funder_partner: "", period_start: "", period_end: "" };

export function ExecutiveOverviewPage() {
  const [filters, setFilters] = useState<ExecutiveFilters>(initialFilters);
  const [attentionView, setAttentionView] = useState<"all" | "intervention" | "severity">("all");
  const [attentionSeverity, setAttentionSeverity] = useState<"critical" | "attention">("critical");
  const overview = useExecutiveOverviewQuery(filters);
  const attention = useExecutiveAttentionQuery(filters);
  const portfolio = useExecutivePortfolioQuery(filters, 1, 100, "health", "asc");
  const isLoading = overview.isLoading || attention.isLoading || portfolio.isLoading;

  function updateFilter<K extends keyof ExecutiveFilters>(key: K, value: ExecutiveFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  if (isLoading && !overview.data) return <LoadingState label="Loading executive portfolio" />;
  if (overview.isError || attention.isError || portfolio.isError) {
    const error = overview.error ?? attention.error ?? portfolio.error;
    return <ExecutiveOverviewError error={error} onRetry={() => { void overview.refetch(); void attention.refetch(); void portfolio.refetch(); }} />;
  }

  const data = overview.data;
  if (!data) return <LoadingState label="Loading executive portfolio" />;

  const projects = portfolio.data?.items ?? [];
  const orderedProjects = [...projects].sort((left, right) => healthRank(left.health) - healthRank(right.health) || left.name.localeCompare(right.name));
  const statusCounts = countHealth(projects);
  const updatedAt = overview.dataUpdatedAt ? new Date(overview.dataUpdatedAt).toLocaleString() : "Not available";

  return (
    <section id="executive-overview-dashboard" className="space-y-6">
      <header className="flex flex-col gap-4 rounded-md border border-black bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF0000]">Senses Hub</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#000000]">Executive Portfolio Dashboard</h2>
          <p className="mt-2 text-sm text-[#000000]/65">Portfolio oversight using live operational and approved financial data.</p><div className="print-only mt-3 text-xs text-[#000000]/70"><p>Reporting period: {filters.period_start || "Current reporting period"} to {filters.period_end || "Current reporting period"}</p><p>Generated: {new Date().toLocaleString()}</p><p>Filters: {activeFilterContext(filters)}</p></div>
        </div>
        <div className="print-hidden flex items-center gap-2 text-xs text-[#000000]/60"><span>Last updated: {updatedAt}</span><Button type="button" variant="outline" size="sm" onClick={() => window.print()} data-testid="export-executive-pdf"><Download className="size-4" aria-hidden="true" />Export PDF</Button></div>
      </header>

      <FilterBar filters={filters} onChange={updateFilter} onReset={() => setFilters(initialFilters)} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Active Projects" value={data.portfolio.active} detail={`${data.portfolio.total} total projects`} />
        <KpiCard label="Overall Project Progress" value={`${formatNumber(data.delivery_progress.progress_pct)}%`} detail={data.delivery_progress.aggregation} />
        <KpiCard label="Management Attention" value={data.management_attention.total} detail={`${data.management_attention.intervention_required} intervention required · ${data.management_attention.critical} critical alerts`} tone="critical" />
        <KpiCard label="Milestone Performance" value={`${formatNumber(data.milestone_performance.completion_rate_pct)}%`} detail={`${data.milestone_performance.completed_on_time} of ${data.milestone_performance.due_in_period} due milestones completed on time`} />
      </div>

      <FinancialExposure summaries={data.financial_summary} projects={projects} />

      <Card>
        <CardHeader><CardTitle>Portfolio Health</CardTitle><p className="text-sm text-[#000000]/60">Ordered by returned health status. Financial figures retain their project currency.</p></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {orderedProjects.length === 0 ? <EmptyMessage message="No projects match the selected filters." /> : <table className="w-full min-w-[900px] text-left text-sm"><thead className="border-y border-[#000000]/10 bg-[#000000]/[0.03] text-xs uppercase tracking-wide text-[#000000]/60"><tr>{["Project", "Progress", "Budget Utilisation", "Milestones", "Schedule Status", "Financial Status", "Overall Health"].map((heading) => <th className="px-5 py-3 font-semibold" key={heading}>{heading}</th>)}</tr></thead><tbody>{orderedProjects.map((project) => <PortfolioRow key={project.id} project={project} />)}</tbody></table>}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <ManagementAttentionFeed alerts={attention.data?.items ?? []} unsupported={attention.data?.unsupported_rule_types ?? []} view={attentionView} severity={attentionSeverity} onViewChange={setAttentionView} onSeverityChange={setAttentionSeverity} />
        <Card><CardHeader><CardTitle>Progress & Risk Mix</CardTitle></CardHeader><CardContent className="space-y-3"><MetricLine label="On track / active health" value={statusCounts.onTrack} tone="green" /><MetricLine label="Needs attention" value={statusCounts.needsAttention} tone="yellow" /><MetricLine label="Critical / delayed" value={statusCounts.critical} tone="red" /><MetricLine label="Open risks" value={data.risks.open} tone="black" /></CardContent></Card>
      </div>
    </section>
  );
}

function ManagementAttentionFeed({ alerts, unsupported, view, severity, onViewChange, onSeverityChange }: {
  alerts: ExecutiveAttentionAlert[];
  unsupported: Array<{ rule_type: string; reason: string }>;
  view: "all" | "intervention" | "severity";
  severity: "critical" | "attention";
  onViewChange: (view: "all" | "intervention" | "severity") => void;
  onSeverityChange: (severity: "critical" | "attention") => void;
}) {
  const filtered = useMemo(
    () => alerts.filter((alert) => view === "intervention" ? alert.intervention_required : view === "severity" ? alert.severity === severity : true),
    [alerts, severity, view],
  );
  return <Card><CardHeader className="gap-3"><div className="flex flex-wrap items-center justify-between gap-3"><CardTitle>Management Attention Required</CardTitle><div className="print-hidden flex flex-wrap gap-2"><Button type="button" size="sm" variant={view === "all" ? "default" : "outline"} onClick={() => onViewChange("all")}>All Alerts</Button><Button type="button" size="sm" variant={view === "intervention" ? "default" : "outline"} onClick={() => onViewChange("intervention")}>Intervention Required Only</Button><Button type="button" size="sm" variant={view === "severity" ? "default" : "outline"} onClick={() => onViewChange("severity")}>By Severity</Button>{view === "severity" ? <select aria-label="Alert severity" className="h-9 rounded-md border border-[#000000]/20 bg-white px-2 text-sm" value={severity} onChange={(event) => onSeverityChange(event.target.value as "critical" | "attention")}><option value="critical">Critical</option><option value="attention">Attention</option></select> : null}</div></div><p className="text-sm text-[#000000]/60">Derived from active project delivery, milestones, finance, updates, and risks.</p></CardHeader><CardContent className="space-y-3">{filtered.length === 0 ? <p className="rounded-md border border-[#16A34A]/30 bg-[#16A34A]/5 p-5 text-sm text-[#16A34A]">No active issues requiring management attention.</p> : filtered.map((alert) => <AttentionCard alert={alert} key={alert.id} />)}{unsupported.length > 0 ? <p className="border-t border-[#000000]/10 pt-3 text-xs text-[#000000]/55">Future alert types awaiting schema support: Funder reporting deadlines, Management approvals, Resource shortages.</p> : null}</CardContent></Card>;
}

function AttentionCard({ alert }: { alert: ExecutiveAttentionAlert }) {
  const critical = alert.intervention_required || alert.severity === "critical";
  return <article className={`rounded-md border p-4 ${critical ? "border-[#FF0000]/35" : "border-[#EAB308]/45"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-bold ${alert.intervention_required ? "bg-[#FF0000] text-white" : "bg-[#EAB308]/20 text-[#000000]"}`}>{alert.intervention_required ? "Intervention Required" : "Monitor"}</span><p className="mt-3 text-sm font-semibold text-[#000000]">What happened: {alert.what_happened}</p></div><span className="text-xs font-bold uppercase tracking-wide text-[#000000]/55">{alert.rule_type.replaceAll("_", " ")}</span></div><dl className="mt-3 grid gap-2 text-sm"><div><dt className="font-semibold text-[#000000]">Project</dt><dd><Link className="text-[#FF0000] underline-offset-4 hover:underline" to={`/executive/portfolio/${alert.project_id}`}>{alert.project_name} ({alert.project_code})</Link></dd></div><div><dt className="font-semibold text-[#000000]">Why it matters</dt><dd className="text-[#000000]/70">{alert.why_it_matters}</dd></div><div><dt className="font-semibold text-[#000000]">Responsible</dt><dd className="text-[#000000]/70">{alert.responsible_person}</dd></div><div><dt className="font-semibold text-[#000000]">Required action</dt><dd className="text-[#000000]/70">{alert.required_action}</dd></div></dl><p className="mt-3 text-xs text-[#000000]/50">Last updated: {new Date(alert.last_updated).toLocaleString()}</p></article>;
}

function FilterBar({ filters, onChange, onReset }: { filters: ExecutiveFilters; onChange: <K extends keyof ExecutiveFilters>(key: K, value: ExecutiveFilters[K]) => void; onReset: () => void }) {
  return <Card><CardHeader className="flex-row items-center justify-between"><CardTitle>Global Filters</CardTitle><Button type="button" variant="outline" size="sm" onClick={onReset}><RotateCcw className="size-4" aria-hidden="true" />Reset</Button></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="space-y-1 text-xs font-semibold text-[#000000]"><span>Portfolio</span><select className="h-10 w-full rounded-md border border-[#000000]/20 bg-white px-3 text-sm" value={filters.portfolio} onChange={(event) => onChange("portfolio", event.target.value as ExecutivePortfolioScope)}><option value="all">All Projects</option><option value="active">Active Projects</option><option value="completed">Completed Projects</option></select></label><FilterSelect label="Status" value={filters.status} onChange={(value) => onChange("status", value)} options={["Planning", "Not Started", "Active", "On Hold", "Completed"]} /><FilterSelect label="Priority" value={filters.priority} onChange={(value) => onChange("priority", value)} options={["Low", "Medium", "High"]} /><FilterSelect label="Health" value={filters.health} onChange={(value) => onChange("health", value)} options={["Active", "At Risk", "Delayed", "Completed"]} /><label className="space-y-1 text-xs font-semibold text-[#000000]"><span>Lead ID</span><Input value={filters.lead} onChange={(event) => onChange("lead", event.target.value)} placeholder="Optional user ID" /></label><label className="space-y-1 text-xs font-semibold text-[#000000]"><span>Funder / Partner</span><Input value={filters.funder_partner} onChange={(event) => onChange("funder_partner", event.target.value)} placeholder="Search partner" /></label><label className="space-y-1 text-xs font-semibold text-[#000000]"><span>Reporting start</span><Input type="date" value={filters.period_start} onChange={(event) => onChange("period_start", event.target.value)} /></label><label className="space-y-1 text-xs font-semibold text-[#000000]"><span>Reporting end</span><Input type="date" value={filters.period_end} onChange={(event) => onChange("period_end", event.target.value)} /></label><p className="text-xs font-normal text-[#000000]/55 sm:col-span-2 lg:col-span-4">Department is not available in the current schema and is intentionally not used as an active filter.</p></CardContent></Card>;
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="space-y-1 text-xs font-semibold text-[#000000]"><span>{label}</span><select className="h-10 w-full rounded-md border border-[#000000]/20 bg-white px-3 text-sm" value={value} onChange={(event) => onChange(event.target.value)}><option value="">All</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

function FinancialExposure({ summaries, projects }: { summaries: ExecutiveFinancialSummary[]; projects: ExecutivePortfolioProject[] }) {
  return <Card><CardHeader><CardTitle>Portfolio Financial Exposure</CardTitle><p className="text-sm text-[#000000]/60">Totals are separated by currency; unavailable finance fields are not inferred.</p></CardHeader><CardContent>{summaries.length === 0 ? <EmptyMessage message="No financial summaries are available for the selected filters." /> : <div className="grid gap-4 md:grid-cols-2">{summaries.map((summary) => { const exceeding = projects.filter((project) => project.currency === summary.currency && Number(project.actual_spend) > Number(project.approved)).length; return <div className="rounded-md border border-[#000000]/15 p-4" key={summary.currency}><div className="flex items-center justify-between"><h4 className="font-bold text-[#000000]">{summary.currency}</h4><span className={Number(summary.utilisation_pct) > 100 ? "font-semibold text-[#FF0000]" : "font-semibold text-[#16A34A]"}>{formatNumber(summary.utilisation_pct)}% utilised</span></div><div className="mt-4 grid grid-cols-2 gap-3 text-sm"><Money label="Approved Budget" value={summary.approved} currency={summary.currency} /><Money label="Actual Spend" value={summary.actual_spend} currency={summary.currency} /><Money label="Remaining Budget" value={summary.remaining} currency={summary.currency} /><Money label="Commitments" value={summary.commitments} currency={summary.currency} /></div><p className="mt-3 text-xs text-[#000000]/55">Forecast expenditure: {displayUnavailable(summary.forecast_expenditure)} · Funds received: {displayUnavailable(summary.funds_received)}</p><p className={`mt-2 text-xs font-semibold ${exceeding > 0 ? "text-[#FF0000]" : "text-[#000000]/55"}`}>Projects exceeding approved budget: {exceeding}</p></div>; })}</div>}</CardContent></Card>;
}

function Money({ label, value, currency }: { label: string; value: number | string | null; currency: string }) { return <div><p className="text-xs text-[#000000]/60">{label}</p><p className="mt-1 font-semibold text-[#000000]">{value === null ? "Not Available" : `${currency} ${formatNumber(value)}`}</p></div>; }
function KpiCard({ label, value, detail, tone = "black" }: { label: string; value: string | number; detail: string; tone?: "black" | "critical" }) { return <Card><CardContent className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-[#000000]/60">{label}</p><p className={`mt-3 text-3xl font-bold ${tone === "critical" ? "text-[#FF0000]" : "text-[#000000]"}`}>{value}</p><p className="mt-2 text-xs leading-5 text-[#000000]/60">{detail}</p></CardContent></Card>; }
function MetricLine({ label, value, tone }: { label: string; value: number; tone: "green" | "yellow" | "red" | "black" }) { const colors = { green: "bg-[#16A34A]", yellow: "bg-[#EAB308]", red: "bg-[#FF0000]", black: "bg-[#000000]" }; return <div className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2"><span className={`size-2 rounded-full ${colors[tone]}`} aria-hidden="true" />{label}</span><strong>{value}</strong></div>; }
function PortfolioRow({ project }: { project: ExecutivePortfolioProject }) { const critical = ["At Risk", "Delayed"].includes(project.health) || Number(project.utilisation_pct) > 100; return <tr className="border-b border-[#000000]/10 last:border-b-0"><td className="px-5 py-4"><Link className="font-semibold text-[#000000] hover:text-[#FF0000]" to={`/executive/portfolio/${project.id}`}>{project.name}</Link><p className="mt-1 text-xs text-[#000000]/55">{project.code} · {project.currency}</p></td><td className="px-5 py-4">{formatNumber(project.delivery_progress_pct)}%</td><td className={`px-5 py-4 font-semibold ${Number(project.utilisation_pct) > 100 ? "text-[#FF0000]" : "text-[#16A34A]"}`}>{project.currency} {formatNumber(project.utilisation_pct)}%</td><td className="px-5 py-4">{project.milestones_due} due · <span className={project.milestones_overdue > 0 ? "text-[#FF0000]" : "text-[#000000]/65"}>{project.milestones_overdue} overdue</span></td><td className="px-5 py-4">{project.health}</td><td className={`px-5 py-4 font-semibold ${Number(project.utilisation_pct) > 100 ? "text-[#FF0000]" : "text-[#16A34A]"}`}>{critical ? "Critical" : "Healthy"}</td><td className={`px-5 py-4 font-semibold ${critical ? "text-[#FF0000]" : project.health === "Completed" ? "text-[#16A34A]" : "text-[#EAB308]"}`}>{project.health}</td></tr>; }
function countHealth(projects: ExecutivePortfolioProject[]) { return projects.reduce((counts, project) => { if (["At Risk", "Delayed"].includes(project.health)) counts.critical += 1; else if (["Active", "Completed"].includes(project.health)) counts.onTrack += 1; else counts.needsAttention += 1; return counts; }, { onTrack: 0, needsAttention: 0, critical: 0 }); }
function healthRank(health: string) { return health === "Delayed" ? 0 : health === "At Risk" ? 1 : health === "Active" ? 2 : 3; }
function formatNumber(value: number | string) { const number = Number(value); return Number.isFinite(number) ? number.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "Not Available"; }
function displayUnavailable(value: number | string | null) { return value === null ? "Not Available" : formatNumber(value); }
function EmptyMessage({ message }: { message: string }) { return <p className="rounded-md border border-dashed border-[#000000]/20 p-5 text-sm text-[#000000]/60">{message}</p>; }
function activeFilterContext(filters: ExecutiveFilters) { const entries = Object.entries(filters).filter(([, value]) => value); return entries.length === 0 ? "All projects" : entries.map(([key, value]) => `${key.replaceAll("_", " ")}: ${value}`).join(" · "); }
function ExecutiveOverviewError({ error, onRetry }: { error: Error | null; onRetry: () => void }) { const accessError = error instanceof ApiError && (error.status === 401 || error.status === 403); return <div className="space-y-3"><ErrorState title={accessError ? (error.status === 401 ? "Executive session required" : "Executive access required") : "Executive dashboard could not be loaded"} message={userFacingErrorMessage(error, { unauthenticated: "Your session has expired. Please sign in again.", forbidden: "This dashboard is available only to Executive Management users.", server: "The Executive Management service is unavailable. Please try again." })} /><Button type="button" variant="outline" onClick={onRetry}>Retry</Button></div>; }
