import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/common/error-state";
import { PageTable } from "@/components/common/page-table";
import { ApiError } from "@/features/auth/api";
import { userFacingErrorMessage } from "@/lib/api-errors";

import { useAllProjectsQuery, useProjectsQuery } from "@/features/projects/hooks";
import { ProjectGridCard, ProjectListRow, ProjectOverviewGridCard, ProjectOverviewListRow } from "@/features/projects/project-view-items";
import { ProjectViewToggle, useProjectView } from "@/features/projects/project-view-toggle";

type ProjectTab = "mine" | "all";

export function ProjectsPage() {
  const [view, setView] = useProjectView();
  const [tab, setTab] = useState<ProjectTab>("mine");
  const projectsQuery = useProjectsQuery();
  const allProjectsQuery = useAllProjectsQuery(tab === "all");
  const activeQuery = tab === "all" ? allProjectsQuery : projectsQuery;
  const projects = activeQuery.data ?? [];

  if (activeQuery.isError) {
    return <ErrorState title={activeQuery.error instanceof ApiError && activeQuery.error.status === 403 ? "Access denied" : "Projects could not be loaded"} message={userFacingErrorMessage(activeQuery.error, { forbidden: "You do not have access to these projects." })} />;
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-red">Project portfolio</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Projects</h2>
          <p className="mt-2 text-sm text-muted-foreground">Review projects and open the workspaces you can access.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex h-[38px] items-center gap-[3px] rounded-lg border bg-surface p-[3px]" role="tablist" aria-label="Project scope">
          <Button className="h-[30px] rounded-md px-[10px] py-0 text-xs" type="button" size="sm" variant={tab === "mine" ? "default" : "ghost"} role="tab" aria-selected={tab === "mine"} onClick={() => setTab("mine")}>My Projects</Button>
          <Button className="h-[30px] rounded-md px-[10px] py-0 text-xs" type="button" size="sm" variant={tab === "all" ? "default" : "ghost"} role="tab" aria-selected={tab === "all"} onClick={() => setTab("all")}>All Projects</Button>
        </div>
        <ProjectViewToggle value={view} onChange={setView} />
      </div>
      <PageTable isLoading={activeQuery.isLoading} isEmpty={!activeQuery.isLoading && projects.length === 0} emptyTitle="No projects available." emptyDescription="Accessible projects will appear here when the backend returns them.">
        {tab === "all" ? (view === "grid" ? <div className="grid gap-4 sm:grid-cols-2">{projects.map((project) => <ProjectOverviewGridCard key={project.id} project={project} />)}</div> : <div className="space-y-3">{projects.map((project) => <ProjectOverviewListRow key={project.id} project={project} />)}</div>) : view === "grid" ? <div className="grid gap-4 sm:grid-cols-2">{projects.map((project) => <ProjectGridCard key={project.id} project={project} />)}</div> : <div className="space-y-3">{projects.map((project) => <ProjectListRow key={project.id} project={project} />)}</div>}
      </PageTable>
    </section>
  );
}
