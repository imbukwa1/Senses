import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks";

import { getExecutiveAttention, getExecutiveOverview, getExecutivePortfolio, getExecutiveProject } from "./api";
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

export function useExecutiveAttentionQuery(filters: ExecutiveFilters) {
  const { status, token, user } = useAuth();
  return useQuery({
    queryKey: ["executive", "attention", filters],
    queryFn: () => getExecutiveAttention(token ?? "", filters),
    enabled: status === "authenticated" && user?.system_role === "executive_management" && Boolean(token),
    retry: false,
  });
}

export function useExecutivePortfolioQuery(filters: ExecutiveFilters, page = 1, pageSize = 25, sortBy = "end_date", sortOrder = "asc") {
  const { status, token, user } = useAuth();
  return useQuery({
    queryKey: ["executive", "portfolio", filters, page, pageSize, sortBy, sortOrder],
    queryFn: () => getExecutivePortfolio(token ?? "", filters, page, pageSize, sortBy, sortOrder),
    enabled: status === "authenticated" && user?.system_role === "executive_management" && Boolean(token),
    retry: false,
  });
}

export function useExecutiveProjectQuery(projectId: string | undefined) {
  const { status, token, user } = useAuth();
  return useQuery({
    queryKey: ["executive", "project", projectId],
    queryFn: () => getExecutiveProject(token ?? "", projectId ?? ""),
    enabled: status === "authenticated" && user?.system_role === "executive_management" && Boolean(token) && Boolean(projectId),
    retry: false,
  });
}
