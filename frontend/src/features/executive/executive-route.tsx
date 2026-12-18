import { Navigate, Outlet, useLocation } from "react-router-dom";

import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";

import { useAuth } from "@/features/auth/hooks";

export function ExecutiveRoute() {
  const location = useLocation();
  const { status, user } = useAuth();

  if (status === "loading") return <LoadingState label="Checking executive access" />;
  if (status !== "authenticated") return <Navigate replace to="/login" state={{ from: location, reason: "auth-required" }} />;
  if (user?.system_role !== "executive_management") {
    return <ErrorState title="Executive access required" message="This area is available only to Executive Management users." />;
  }

  return <Outlet />;
}
