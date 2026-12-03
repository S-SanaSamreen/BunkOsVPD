import { AnalyticsFilter, AnalyticsDashboardData } from "@/types/analytics";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IAnalyticsService {
  getDashboardData(filter: AnalyticsFilter): Promise<AnalyticsDashboardData>;
}

class FastAPIAnalyticsService implements IAnalyticsService {
  async getDashboardData(filter: AnalyticsFilter): Promise<AnalyticsDashboardData> {
    return apiClient.get<AnalyticsDashboardData>(
      `/analytics${buildQueryString({ stationId: filter.stationId })}`
    );
  }
}

export const MockAnalyticsService: IAnalyticsService = new FastAPIAnalyticsService();
