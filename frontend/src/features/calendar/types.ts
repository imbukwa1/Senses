export type CalendarEventColor = "blue" | "green" | "red" | "amber" | "purple" | "teal";

export type CalendarEvent = {
  id: string;
  source_type: "manual" | "work_plan";
  source_id: string;
  project_id: string | null;
  project_name: string | null;
  phase_name: string | null;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  all_day: boolean;
  color: CalendarEventColor;
  created_by: string;
  creator_name: string;
  created_at: string;
  updated_at: string;
};

export type CalendarEventPayload = Pick<CalendarEvent, "title" | "description" | "start_at" | "end_at" | "all_day" | "color" | "project_id">;
