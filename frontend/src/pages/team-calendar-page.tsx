import { CalendarDays, Clock, MapPin } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/common/error-state";
import { useCalendarEventsQuery } from "@/features/calendar/hooks";
import type { CalendarEvent } from "@/features/calendar/types";
import { userFacingErrorMessage } from "@/lib/api-errors";

export function TeamCalendarPage() {
  const calendarQuery = useCalendarEventsQuery();
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const events = calendarQuery.data ?? [];

  if (calendarQuery.isError) {
    return <ErrorState title="Team calendar could not be loaded" message={userFacingErrorMessage(calendarQuery.error)} />;
  }

  return <section className="space-y-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-blue">Team activity</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10243e]">Team Calendar</h2><p className="mt-2 text-sm text-muted-foreground">View scheduled work-plan and team events.</p></div></div><div className="grid gap-4">{calendarQuery.isLoading ? <p className="rounded-2xl border border-[#dce5ee] bg-surface p-5 text-sm text-muted-foreground">Loading calendar events…</p> : null}{!calendarQuery.isLoading && events.length === 0 ? <p className="rounded-2xl border border-[#dce5ee] bg-surface p-5 text-sm text-muted-foreground">No calendar events are scheduled.</p> : null}{events.map((event) => <CalendarEventCard key={`${event.source_type}-${event.id}`} event={event} onSelect={setSelected} />)}</div>{selected ? <EventDetails event={selected} onClose={() => setSelected(null)} /> : null}</section>;
}

function CalendarEventCard({ event, onSelect }: { event: CalendarEvent; onSelect: (event: CalendarEvent) => void }) {
  const date = new Date(event.start_at);
  return <article className="flex flex-col gap-4 rounded-2xl border border-[#dce5ee] bg-surface p-5 shadow-soft sm:flex-row sm:items-center"><div className="w-14 shrink-0 overflow-hidden rounded-xl border border-[#cbdce9] text-center"><span className="block bg-primary py-1 text-[10px] font-bold text-white">{formatMonth(date)}</span><strong className="block py-2 text-xl text-[#10243e]">{formatDay(date)}</strong></div><div className="min-w-0 flex-1"><h3 className="text-base font-bold text-[#10243e]">{event.title}</h3><p className="mt-1 text-xs font-semibold text-primary">{event.project_name ?? event.phase_name ?? (event.source_type === "work_plan" ? "Work plan" : "Team event")}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {event.all_day ? "All day" : formatTime(date)}</span>{event.project_name ? <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {event.project_name}</span> : null}</div></div><button type="button" onClick={() => onSelect(event)} className="self-start rounded-lg border px-3 py-2 text-xs font-bold text-foreground sm:self-center">Details</button></article>;
}

function EventDetails({ event, onClose }: { event: CalendarEvent; onClose: () => void }) {
  const date = new Date(event.start_at);
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[#10243e]/50 p-5" role="dialog" aria-modal="true" aria-labelledby="event-title"><div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"><div className="flex items-start justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-blue">{event.project_name ?? "Team event"}</p><h3 id="event-title" className="mt-2 text-xl font-bold text-[#10243e]">{event.title}</h3></div><button type="button" onClick={onClose} className="text-xl text-muted-foreground" aria-label="Close event details">×</button></div><p className="mt-4 text-sm text-muted-foreground">{event.description ?? "No additional description is available."}</p><p className="mt-4 text-sm text-muted-foreground">{formatDate(date)} · {event.all_day ? "All day" : formatTime(date)}</p><button type="button" onClick={onClose} className="mt-6 w-full rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Close</button></div></div>;
}

function formatMonth(value: Date) {
  return new Intl.DateTimeFormat(undefined, { month: "short" }).format(value).toUpperCase();
}

function formatDay(value: Date) {
  return new Intl.DateTimeFormat(undefined, { day: "2-digit" }).format(value);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" }).format(value);
}

function formatTime(value: Date) {
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(value);
}

export function EventsIcon() { return <CalendarDays className="size-5" aria-hidden="true" />; }
