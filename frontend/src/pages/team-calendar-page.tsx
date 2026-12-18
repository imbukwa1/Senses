import { CalendarDays, Clock, History, MapPin, Pencil, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ErrorState } from "@/components/common/error-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useProjectsQuery } from "@/features/projects/hooks";
import type { ProjectSummary } from "@/features/projects/types";
import { useCalendarEventsQuery, useCreateCalendarEventMutation, useUpdateCalendarEventMutation } from "@/features/calendar/hooks";
import type { CalendarEvent, CalendarEventColor, CalendarEventPayload } from "@/features/calendar/types";
import { userFacingErrorMessage } from "@/lib/api-errors";

const colors: CalendarEventColor[] = ["red", "blue", "green", "amber", "purple", "teal"];

export function TeamCalendarPage() {
  const calendarQuery = useCalendarEventsQuery();
  const projectsQuery = useProjectsQuery();
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const events = calendarQuery.data ?? [];
  const now = Date.now();
  const upcomingEvents = events.filter((event) => !isPastEvent(event, now));
  const pastEvents = events.filter((event) => isPastEvent(event, now));
  const filteredHistory = useMemo(() => pastEvents.filter((event) => matchesHistorySearch(event, historySearch)), [historySearch, pastEvents]);
  const projects = projectsQuery.data ?? [];

  if (calendarQuery.isError) {
    return <ErrorState title="Team calendar could not be loaded" message={userFacingErrorMessage(calendarQuery.error)} />;
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-red">Team activity</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Team Calendar</h2>
          <p className="mt-2 text-sm text-muted-foreground">View upcoming work-plan and team events.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setHistoryOpen(true)}><History className="size-4" aria-hidden="true" />History{pastEvents.length ? ` (${pastEvents.length})` : ""}</Button>
          <Button type="button" onClick={() => setCreateOpen(true)}><Plus className="size-4" aria-hidden="true" />Add event</Button>
        </div>
      </div>
      <div className="grid gap-4">
        {calendarQuery.isLoading ? <p className="rounded-2xl border bg-surface p-5 text-sm text-muted-foreground">Loading calendar events…</p> : null}
        {!calendarQuery.isLoading && upcomingEvents.length === 0 ? <p className="rounded-2xl border bg-surface p-5 text-sm text-muted-foreground">No upcoming calendar events are scheduled.</p> : null}
        {upcomingEvents.map((event) => <CalendarEventCard key={`${event.source_type}-${event.id}`} event={event} onSelect={setSelected} onEdit={setEditing} />)}
      </div>
      {selected ? <EventDetails event={selected} onClose={() => setSelected(null)} onEdit={() => { setEditing(selected); setSelected(null); }} /> : null}
      <EventFormDialog event={editing} open={createOpen || Boolean(editing)} projects={projects} projectsLoading={projectsQuery.isLoading} onOpenChange={(open) => { if (!open) { setCreateOpen(false); setEditing(null); } }} />
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>Calendar history</DialogTitle><DialogDescription>Past events are kept here for reference.</DialogDescription></DialogHeader>
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" aria-hidden="true" /><Input className="pl-9" value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search event name or date, e.g. Dec 15" aria-label="Search calendar history" /></div>
          <div className="grid gap-3">{filteredHistory.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No past events match your search.</p> : filteredHistory.map((event) => <CalendarEventCard key={`${event.source_type}-${event.id}`} event={event} onSelect={(item) => { setSelected(item); setHistoryOpen(false); }} onEdit={(item) => { setEditing(item); setHistoryOpen(false); }} />)}</div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function EventFormDialog({ event, onOpenChange, open, projects, projectsLoading }: { event: CalendarEvent | null; open: boolean; onOpenChange: (open: boolean) => void; projects: ProjectSummary[]; projectsLoading: boolean }) {
  const createEvent = useCreateCalendarEventMutation();
  const updateEvent = useUpdateCalendarEventMutation();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [color, setColor] = useState<CalendarEventColor>("red");
  const [projectId, setProjectId] = useState("");
  const isEditing = Boolean(event);
  const mutation = isEditing ? updateEvent : createEvent;

  useEffect(() => {
    if (!open) return;
    setTitle(event?.title ?? "");
    setDescription(event?.description ?? "");
    setStartAt(toLocalDateTime(event?.start_at));
    setEndAt(toLocalDateTime(event?.end_at));
    setColor(event?.color ?? "red");
    setProjectId(event?.project_id ?? "");
    createEvent.reset();
    updateEvent.reset();
  }, [event, open]);

  function close() { mutation.reset(); onOpenChange(false); }

  async function submit(formEvent: React.FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!startAt || !endAt) return;
    const payload: CalendarEventPayload = { title: title.trim(), description: description.trim() || null, start_at: new Date(startAt).toISOString(), end_at: new Date(endAt).toISOString(), all_day: false, color, project_id: projectId || null };
    try {
      if (event) await updateEvent.mutateAsync({ eventId: event.id, payload });
      else await createEvent.mutateAsync(payload);
      close();
    } catch { return; }
  }

  return <Dialog open={open} onOpenChange={(nextOpen) => nextOpen ? onOpenChange(true) : close()}>
    <DialogContent>
      <DialogHeader><DialogTitle>{isEditing ? "Edit calendar event" : "Add calendar event"}</DialogTitle><DialogDescription>{isEditing ? "Update the shared event details." : "Create a shared event for the SENSES team."}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={(formEvent) => void submit(formEvent)}>
        <div className="space-y-2"><Label htmlFor="calendar-event-title">Title</Label><Input id="calendar-event-title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={200} /></div>
        <div className="space-y-2"><Label htmlFor="calendar-event-project">Project</Label><select id="calendar-event-project" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={projectsLoading}><option value="">No project (Team event)</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="calendar-event-description">Description</Label><Textarea id="calendar-event-description" value={description} onChange={(event) => setDescription(event.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="calendar-event-start">Starts</Label><Input id="calendar-event-start" type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required /></div><div className="space-y-2"><Label htmlFor="calendar-event-end">Ends</Label><Input id="calendar-event-end" type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required /></div></div>
        <div className="space-y-2"><Label htmlFor="calendar-event-color">Color</Label><select id="calendar-event-color" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={color} onChange={(event) => setColor(event.target.value as CalendarEventColor)}>{colors.map((option) => <option key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</option>)}</select></div>
        {mutation.error ? <p className="text-sm text-error">{userFacingErrorMessage(mutation.error instanceof Error ? mutation.error : null, { action: "calendar event" })}</p> : null}
        <DialogFooter><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : isEditing ? "Save changes" : "Add event"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

function CalendarEventCard({ event, onSelect, onEdit }: { event: CalendarEvent; onSelect: (event: CalendarEvent) => void; onEdit: (event: CalendarEvent) => void }) {
  const date = new Date(event.start_at);
  return <article className="flex flex-col gap-4 rounded-2xl border bg-surface p-5 shadow-soft sm:flex-row sm:items-center"><div className="w-14 shrink-0 overflow-hidden rounded-xl border text-center"><span className="block bg-primary py-1 text-[10px] font-bold text-primary-foreground">{formatMonth(date)}</span><strong className="block py-2 text-xl text-foreground">{formatDay(date)}</strong></div><div className="min-w-0 flex-1"><h3 className="text-base font-bold text-foreground">{event.title}</h3><p className="mt-1 text-xs font-semibold text-primary">{event.project_name ?? (event.source_type === "work_plan" ? "Work plan" : "Team event")}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {event.all_day ? "All day" : formatTime(date)}</span>{event.project_name ? <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {event.project_name}</span> : null}</div></div><div className="flex gap-2 self-start sm:self-center"><button type="button" onClick={() => onSelect(event)} className="rounded-lg border px-3 py-2 text-xs font-bold text-foreground">Details</button>{event.source_type === "manual" ? <button type="button" onClick={() => onEdit(event)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-bold text-foreground" aria-label={`Edit ${event.title}`}><Pencil className="size-3.5" />Edit</button> : null}</div></article>;
}

function EventDetails({ event, onClose, onEdit }: { event: CalendarEvent; onClose: () => void; onEdit: () => void }) {
  const date = new Date(event.start_at);
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-5" role="dialog" aria-modal="true" aria-labelledby="event-title"><div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"><div className="flex items-start justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-red">{event.project_name ?? (event.source_type === "work_plan" ? "Work plan" : "Team event")}</p><h3 id="event-title" className="mt-2 text-xl font-bold text-foreground">{event.title}</h3></div><button type="button" onClick={onClose} className="text-xl text-muted-foreground" aria-label="Close event details">×</button></div><p className="mt-4 text-sm text-muted-foreground">{event.description ?? "No additional description is available."}</p><p className="mt-4 text-sm text-muted-foreground">{formatDate(date)} · {event.all_day ? "All day" : formatTime(date)}</p><div className="mt-6 flex gap-2"><Button type="button" variant="outline" className="flex-1" onClick={onClose}>Close</Button>{event.source_type === "manual" ? <Button type="button" className="flex-1" onClick={onEdit}>Edit</Button> : null}</div></div></div>;
}

function isPastEvent(event: CalendarEvent, now: number) { return new Date(event.end_at).getTime() <= now; }

function matchesHistorySearch(event: CalendarEvent, query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const start = new Date(event.start_at);
  const dateLabels = [formatDate(start), new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(start), new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric" }).format(start)];
  return [event.title, ...dateLabels].some((value) => value.toLowerCase().includes(normalized));
}

function toLocalDateTime(value: string | undefined) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatMonth(value: Date) { return new Intl.DateTimeFormat(undefined, { month: "short" }).format(value).toUpperCase(); }
function formatDay(value: Date) { return new Intl.DateTimeFormat(undefined, { day: "2-digit" }).format(value); }
function formatDate(value: Date) { return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" }).format(value); }
function formatTime(value: Date) { return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(value); }

export function EventsIcon() { return <CalendarDays className="size-5" aria-hidden="true" />; }
