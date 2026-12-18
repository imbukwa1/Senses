import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks";

import { getExecutiveOverview, getExecutivePortfolio } from "./api";
import type { ExecutiveFilters } from "./types";

export function useExecutiveOverviewQuery(filters: ExecutiveFilters) {
  const { status, token, user } = useAuth();
  return useQuery({
    queryKey: ["executive", "overview", filters],
    queryFn: () => getExecutiveOverview(token ?? "", filters),
    enabled: status === "authenticated" && user?.system_role === "executive_management" && Boolean(token),
    retry: false,
  });
}

export function useExecutivePortfolioQuery(filters: ExecutiveFilters) {
  const { status, token, user } = useAuth();
  return useQuery({
    queryKey: ["executive", "portfolio", filters],
    queryFn: () => getExecutivePortfolio(token ?? "", filters),
    enabled: status === "authenticated" && user?.system_role === "executive_management" && Boolean(token),
    retry: false,
  });
}
