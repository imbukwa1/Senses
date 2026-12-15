import { CalendarDays, ClipboardCheck, FolderKanban, Home } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

export type NavigationItem = {
  label: string;
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  end?: boolean;
};

export const navigationItems: NavigationItem[] = [
  {
    label: "Overview",
    to: "/",
    icon: Home,
    end: true,
  },
  {
    label: "Projects",
    to: "/projects",
    icon: FolderKanban,
  },
  {
    label: "My Work",
    to: "/my-work",
    icon: ClipboardCheck,
  },
  {
    label: "Team Calendar",
    to: "/team-calendar",
    icon: CalendarDays,
  },
];
