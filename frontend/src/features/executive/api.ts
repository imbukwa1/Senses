import { apiRequest } from "@/features/auth/api";

import type { ExecutiveFilters, ExecutiveOverview, ExecutivePortfolioResponse } from "./types";

function queryString(filters: Partial<ExecutiveFilters>) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const value = params.toString();
  return value ? `?${value}` : "";
}

export function getExecutiveOverview(token: string, filters: ExecutiveFilters) {
  return apiRequest<ExecutiveOverview>(`/api/v1/executive/overview${queryString(filters)}`, {}, token);
}

export function getExecutivePortfolio(token: string, filters: ExecutiveFilters) {
  const params = new URLSearchParams({ page: "1", page_size: "100", sort_by: "health", sort_order: "asc" });
  Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
  return apiRequest<ExecutivePortfolioResponse>(`/api/v1/executive/portfolio?${params.toString()}`, {}, token);
}

export function getExecutiveProject(token: string, projectId: string) {
  return apiRequest(`/api/v1/executive/portfolio/${projectId}`, {}, token);
}
