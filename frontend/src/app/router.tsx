import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import { LoadingState } from "@/components/common/loading-state";
import { ErrorBoundary } from "@/components/common/error-boundary";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute } from "@/features/auth/protected-route";
import { ProjectsHeaderActions } from "@/features/projects/project-header-actions";
import { MyWorkPage } from "@/pages/my-work-page";
import { ProjectDetailPlaceholderPage } from "@/pages/project-detail-placeholder-page";
import { ExecutiveRoute } from "@/features/executive/executive-route";
import { useAuth } from "@/features/auth/hooks";

const LoginPage = lazy(() => import("@/pages/login-page").then((module) => ({ default: module.LoginPage })));
const AttentionPage = lazy(() => import("@/pages/attention-page").then((module) => ({ default: module.AttentionPage })));
const HomePage = lazy(() => import("@/pages/placeholders/home-page").then((module) => ({ default: module.HomePage })));
const TeamCalendarPage = lazy(() => import("@/pages/team-calendar-page").then((module) => ({ default: module.TeamCalendarPage })));
const NotFoundPage = lazy(() => import("@/pages/placeholders/not-found-page").then((module) => ({ default: module.NotFoundPage })));
const ProjectsPage = lazy(() => import("@/pages/placeholders/projects-page").then((module) => ({ default: module.ProjectsPage })));
const SearchPage = lazy(() => import("@/pages/placeholders/search-page").then((module) => ({ default: module.SearchPage })));
const ExecutiveOverviewPage = lazy(() => import("@/pages/executive-overview-page").then((module) => ({ default: module.ExecutiveOverviewPage })));
const ExecutivePortfolioPage = lazy(() => import("@/pages/executive-portfolio-page").then((module) => ({ default: module.ExecutivePortfolioPage })));

function RouteLoader({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingState label="Loading page" />}>{children}</Suspense>;
}

function ExecutiveLazyRoute({ children }: { children: React.ReactNode }) {
  return <ErrorBoundary><RouteLoader>{children}</RouteLoader></ErrorBoundary>;
}

function RootLanding() {
  const { user } = useAuth();
  if (user?.system_role === "executive_management") return <Navigate replace to="/executive/overview" />;
  return <RouteLoader><HomePage /></RouteLoader>;
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <RouteLoader>
        <LoginPage />
      </RouteLoader>
    ),
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <RootLanding />
        ),
        handle: {
          title: "Dashboard",
          subtitle: "Manage projects, work items, and team activity.",
          breadcrumbs: [{ label: "Dashboard" }],
        },
      },
      {
        path: "attention",
        element: (
          <RouteLoader>
            <AttentionPage />
          </RouteLoader>
        ),
        handle: {
          title: "Attention",
          subtitle: "Work and project items that need review.",
          breadcrumbs: [{ label: "Attention" }],
        },
      },
      {
        path: "my-work",
        element: (
          <RouteLoader>
            <MyWorkPage />
          </RouteLoader>
        ),
        handle: {
          title: "My Work",
          subtitle: "Tasks assigned to or supported by you.",
          breadcrumbs: [{ label: "My Work" }],
        },
      },
      {
        path: "team-calendar",
        element: (
          <RouteLoader>
            <TeamCalendarPage />
          </RouteLoader>
        ),
        handle: {
          title: "Team Calendar",
          subtitle: "View scheduled work and team events.",
          breadcrumbs: [{ label: "Team Calendar" }],
        },
      },
      {
        path: "projects",
        element: (
          <RouteLoader>
            <ProjectsPage />
          </RouteLoader>
        ),
        handle: {
          title: "Projects",
          subtitle: "View projects you can access.",
          breadcrumbs: [{ label: "Projects" }],
          actions: <ProjectsHeaderActions />,
        },
      },
      {
        path: "projects/:projectId",
        element: (
          <RouteLoader>
            <ProjectDetailPlaceholderPage />
          </RouteLoader>
        ),
        handle: {
          title: "Project",
          breadcrumbs: [{ label: "Projects", href: "/projects" }, { label: "Project" }],
        },
      },
      {
        path: "search",
        element: (
          <RouteLoader>
            <SearchPage />
          </RouteLoader>
        ),
        handle: {
          title: "Search",
          subtitle: "Find accessible projects, phases, and tasks.",
          breadcrumbs: [{ label: "Search" }],
        },
      },
      {
        path: "executive",
        element: <ExecutiveRoute />,
        children: [
          {
            path: "overview",
            element: <ExecutiveLazyRoute><ExecutiveOverviewPage /></ExecutiveLazyRoute>,
            handle: { title: "Executive Overview", subtitle: "Executive Portfolio Dashboard", breadcrumbs: [{ label: "Executive Management" }, { label: "Overview" }] },
          },
          {
            path: "portfolio",
            element: <ExecutiveLazyRoute><ExecutivePortfolioPage /></ExecutiveLazyRoute>,
            handle: { title: "Project Portfolio", subtitle: "Executive project portfolio", breadcrumbs: [{ label: "Executive Management" }, { label: "Project Portfolio" }] },
          },
          {
            path: "portfolio/:projectId",
            element: <ExecutiveLazyRoute><ExecutivePortfolioPage /></ExecutiveLazyRoute>,
            handle: { title: "Project Portfolio", subtitle: "Executive project portfolio", breadcrumbs: [{ label: "Executive Management" }, { label: "Project Portfolio" }] },
          },
        ],
      },
      {
        path: "*",
        element: (
          <RouteLoader>
            <NotFoundPage />
          </RouteLoader>
        ),
        handle: {
          title: "Not found",
          breadcrumbs: [{ label: "Not found" }],
        },
      },
    ],
  },
]);
