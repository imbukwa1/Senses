import { AlertTriangle, ArrowRight, BriefcaseBusiness, CalendarDays, CheckCircle2, FolderKanban } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { useAttentionQuery, useMyWorkQuery, useProjectsQuery } from "@/features/projects/hooks";
import type { ProjectSummary } from "@/features/projects/types";

export function HomePage() {
  const projectsQuery = useProjectsQuery();
  const myWorkQuery = useMyWorkQuery();
  const attentionQuery = useAttentionQuery();
  const projects = projectsQuery.data ?? [];
  const myWork = myWorkQuery.data ?? [];
  const attention = attentionQuery.data ?? [];
  const activeProjects = projects.filter((project) => project.status !== "Completed" && !project.archived_at);
  const openWork = myWork.filter((item) => item.status !== "Completed");
  const loading = projectsQuery.isLoading || myWorkQuery.isLoading || attentionQuery.isLoading;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-[#dce5ee] bg-surface p-6 shadow-soft sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-blue">Project workspace</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10243e]">Welcome to SENSES</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">Keep projects moving, review work that needs attention, and stay aligned with your team.</p>
        </div>
        <Link to="/projects" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:brightness-95">
          <FolderKanban className="size-4" aria-hidden="true" /> View projects
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardCard icon={<FolderKanban className="size-5 text-primary" />} label="Accessible projects" value={metricValue(projectsQuery.isLoading, projects.length)} detail="Projects available to you" to="/projects" />
        <DashboardCard icon={<BriefcaseBusiness className="size-5 text-primary" />} label="Active projects" value={metricValue(projectsQuery.isLoading, activeProjects.length)} detail="Projects currently in progress" to="/projects" />
        <DashboardCard icon={<CheckCircle2 className="size-5 text-success" />} label="Open work" value={metricValue(myWorkQuery.isLoading, openWork.length)} detail="Tasks assigned or supported by you" to="/my-work" />
        <DashboardCard icon={<AlertTriangle className="size-5 text-warning" />} label="Needs attention" value={metricValue(attentionQuery.isLoading, attention.length)} detail="Items requiring review" to="/attention" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-2xl border border-[#dce5ee] bg-surface p-6 shadow-soft" aria-labelledby="projects-heading">
          <div className="flex items-center justify-between gap-3">
            <div><h3 id="projects-heading" className="text-base font-bold text-[#10243e]">Your projects</h3><p className="text-sm text-muted-foreground">Projects you can access.</p></div>
            <Link to="/projects" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">View all <ArrowRight className="size-4" /></Link>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {projects.slice(0, 4).map((project) => <ProjectCard key={project.id} project={project} />)}
            {!loading && projects.length === 0 ? <p className="text-sm text-muted-foreground">No projects are available yet.</p> : null}
            {loading ? <p className="text-sm text-muted-foreground">Loading projects…</p> : null}
          </div>
        </section>

        <section className="rounded-2xl border border-[#dce5ee] bg-surface p-5 shadow-soft" aria-labelledby="attention-heading">
          <div className="flex items-center justify-between gap-3"><div><h3 id="attention-heading" className="text-base font-bold text-[#10243e]">Attention</h3><p className="text-sm text-muted-foreground">Work needing review.</p></div><Link to="/attention" className="text-sm font-semibold text-primary hover:underline">Open</Link></div>
          <div className="mt-5 space-y-3">
            {attention.slice(0, 3).map((item) => <Link key={`${item.type}-${item.task_id ?? item.phase_id ?? item.project_id}`} to={`/projects/${item.project_id}`} className="block rounded-xl border border-[#dce5ee] bg-[#f8fafc] p-4"><p className="text-sm font-bold text-[#10243e]">{item.reason}</p><p className="mt-1 text-xs text-muted-foreground">{item.project_name}</p></Link>)}
            {!attentionQuery.isLoading && attention.length === 0 ? <p className="text-sm text-muted-foreground">Nothing needs attention right now.</p> : null}
            {attentionQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading attention items…</p> : null}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-[#dce5ee] bg-surface p-6 shadow-soft" aria-labelledby="work-heading">
        <div className="flex items-center justify-between gap-3"><div><h3 id="work-heading" className="text-base font-bold text-[#10243e]">My work</h3><p className="text-sm text-muted-foreground">Tasks assigned to or supported by you.</p></div><Link to="/my-work" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">See all <ArrowRight className="size-4" /></Link></div>
        <div className="mt-4 divide-y divide-border">
          {openWork.slice(0, 4).map((item) => <Link key={item.task_id} to={`/projects/${item.project_id}?phase=${item.phase_id}&task=${item.task_id}`} className="flex items-center gap-4 py-4 transition hover:bg-background"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8f3fb]"><CalendarDays className="size-4 text-primary" /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-[#10243e]">{item.task_name}</p><p className="mt-1 text-xs text-muted-foreground">{item.project_name} · {item.phase_name}</p></div><span className="rounded-full bg-[#e8f3fb] px-2 py-1 text-[11px] font-bold text-primary">{item.action_label ?? item.status}</span></Link>)}
          {!myWorkQuery.isLoading && openWork.length === 0 ? <p className="py-4 text-sm text-muted-foreground">No open work assigned to you.</p> : null}
          {myWorkQuery.isLoading ? <p className="py-4 text-sm text-muted-foreground">Loading your work…</p> : null}
        </div>
      </section>
    </section>
  );
}

function ProjectCard({ project }: { project: ProjectSummary }) {
  return <Link to={`/projects/${project.id}`} className="rounded-xl border border-[#dce5ee] p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h4 className="truncate font-bold text-[#10243e]">{project.name}</h4><p className="mt-1 text-xs text-muted-foreground">{project.code}</p></div><span className="rounded-full bg-[#e8f3fb] px-2 py-1 text-[11px] font-bold text-primary">{project.health_label}</span></div><p className="mt-4 text-xs text-muted-foreground">Lead: {project.project_lead.name}</p></Link>;
}

function DashboardCard({ detail, icon, label, to, value }: { detail: string; icon: ReactNode; label: string; to: string; value: string }) {
  return <Link to={to} className="group rounded-2xl border border-[#dce5ee] bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40"><div className="flex items-start justify-between"><div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-[#10243e]">{value}</p></div><div className="grid size-11 place-items-center rounded-xl border border-[#dce5ee] bg-[#e8f3fb]">{icon}</div></div><p className="mt-3 text-xs text-muted-foreground">{detail}</p></Link>;
}

function metricValue(isLoading: boolean, value: number) {
  return isLoading ? "—" : String(value);
}
