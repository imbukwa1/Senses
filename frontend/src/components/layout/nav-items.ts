import { BarChart3, CalendarDays, ClipboardCheck, FolderKanban, Home, Layers3 } from "lucide-react";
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

export const executiveNavigationItems: NavigationItem[] = [
  { label: "Executive Overview", to: "/executive/overview", icon: BarChart3 },
  { label: "Project Portfolio", to: "/executive/portfolio", icon: Layers3 },
  { label: "Team Calendar", to: "/team-calendar", icon: CalendarDays },
];
