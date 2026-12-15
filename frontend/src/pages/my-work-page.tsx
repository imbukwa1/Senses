import { ArrowRight, CheckCircle2, CircleAlert, ListChecks } from "lucide-react";
import { Link } from "react-router-dom";

import { ErrorState } from "@/components/common/error-state";
import { useMyWorkQuery } from "@/features/projects/hooks";
import { userFacingErrorMessage } from "@/lib/api-errors";

export function MyWorkPage() {
  const myWorkQuery = useMyWorkQuery();
  const items = myWorkQuery.data ?? [];

  if (myWorkQuery.isError) {
    return <ErrorState title="My Work could not be loaded" message={userFacingErrorMessage(myWorkQuery.error)} />;
  }

  return <section className="space-y-6"><div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-blue">Your work</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10243e]">My Work</h2><p className="mt-2 text-sm text-muted-foreground">Tasks assigned to or supported by you.</p></div><div className="grid gap-4">{myWorkQuery.isLoading ? <p className="rounded-2xl border border-[#dce5ee] bg-surface p-5 text-sm text-muted-foreground">Loading your work…</p> : null}{!myWorkQuery.isLoading && items.length === 0 ? <p className="rounded-2xl border border-[#dce5ee] bg-surface p-5 text-sm text-muted-foreground">No work items are assigned to you.</p> : null}{items.map((item) => <article key={item.task_id} className="flex flex-col gap-4 rounded-2xl border border-[#dce5ee] bg-surface p-5 shadow-soft sm:flex-row sm:items-center"><div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e8f3fb] text-primary"><ListChecks className="size-5" /></div><div className="min-w-0 flex-1"><p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{item.project_code} · {item.phase_name}</p><h3 className="mt-1 text-base font-bold text-[#10243e]">{item.task_name}</h3><p className="mt-2 text-xs text-muted-foreground">{item.project_name}{item.due_date ? ` · Due ${formatDate(item.due_date)}` : ""}</p></div><div className="flex items-center gap-3 self-start sm:self-center"><span className={item.overdue || item.status === "Blocked" ? "inline-flex items-center gap-1 rounded-full bg-[#fff4df] px-3 py-1.5 text-xs font-bold text-warning" : "inline-flex items-center gap-1 rounded-full bg-[#eaf6f0] px-3 py-1.5 text-xs font-bold text-success"}>{item.overdue || item.status === "Blocked" ? <CircleAlert className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}{item.action_label ?? item.status}</span><Link to={`/projects/${item.project_id}?phase=${item.phase_id}&task=${item.task_id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Open <ArrowRight className="size-4" /></Link></div></article>)}</div></section>;
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short" }).format(date);
}
