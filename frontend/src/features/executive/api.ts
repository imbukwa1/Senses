import { apiRequest } from "@/features/auth/api";

import type { ExecutiveAttentionResponse, ExecutiveFilters, ExecutiveOverview, ExecutivePortfolioResponse, ExecutiveProjectDetail } from "./types";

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

export function getExecutiveAttention(token: string, filters: ExecutiveFilters) {
  return apiRequest<ExecutiveAttentionResponse>(`/api/v1/executive/attention${queryString(filters)}`, {}, token);
}

export function getExecutivePortfolio(token: string, filters: ExecutiveFilters, page = 1, pageSize = 25, sortBy = "end_date", sortOrder = "asc") {
  const params = new URLSearchParams({ page: String(page), page_size: String(pageSize), sort_by: sortBy, sort_order: sortOrder });
  Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
  return apiRequest<ExecutivePortfolioResponse>(`/api/v1/executive/portfolio?${params.toString()}`, {}, token);
}

export function getExecutiveProject(token: string, projectId: string) {
  return apiRequest<ExecutiveProjectDetail>(`/api/v1/executive/portfolio/${projectId}`, {}, token);
}
