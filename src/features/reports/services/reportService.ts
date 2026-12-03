import { ReportCategory, ReportFilter, ReportDataset } from "@/types/reports";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IReportService {
  getReport(category: ReportCategory, filter: ReportFilter): Promise<ReportDataset>;
}

class FastAPIReportService implements IReportService {
  async getReport(category: ReportCategory, filter: ReportFilter): Promise<ReportDataset> {
    return apiClient.get<ReportDataset>(
      `/reports/${category}${buildQueryString({ stationId: filter.stationId })}`
    );
  }
}

export const MockReportService: IReportService = new FastAPIReportService();
