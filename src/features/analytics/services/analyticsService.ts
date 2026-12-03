import { AnalyticsFilter, AnalyticsDashboardData } from "@/types/analytics";
import { apiFetch } from "@/lib/api/client";

export interface IAnalyticsService {
  getDashboardData(filter: AnalyticsFilter): Promise<AnalyticsDashboardData>;
}

class ApiAnalyticsService implements IAnalyticsService {
  async getDashboardData(filter: AnalyticsFilter): Promise<AnalyticsDashboardData> {
    const params = new URLSearchParams();
    if (filter.stationId && filter.stationId !== "ALL") {
      params.set("stationId", filter.stationId);
    }
    if (filter.dateRange) params.set("dateRange", filter.dateRange);
    if (filter.dateFrom) params.set("dateFrom", filter.dateFrom);
    if (filter.dateTo) params.set("dateTo", filter.dateTo);
    const qs = params.toString();
    return apiFetch<AnalyticsDashboardData>(`/insights/analytics${qs ? `?${qs}` : ""}`);
  }
}

export const MockAnalyticsService = new ApiAnalyticsService();
