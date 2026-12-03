import {
  VarianceManagementItem,
  VarianceFilter,
  VarianceMetrics,
} from "@/types/variance-management";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IVarianceManagementService {
  getVariances(stationId: string, filters?: VarianceFilter): Promise<VarianceManagementItem[]>;
  getVariance(id: string): Promise<VarianceManagementItem | null>;
  startReview(id: string): Promise<void>;
  resolveVariance(id: string, resolutionNotes: string): Promise<void>;
  dismissVariance(id: string, reason: string): Promise<void>;
  getMetrics(stationId: string): Promise<VarianceMetrics>;
}

class FastAPIVarianceManagementService implements IVarianceManagementService {
  async getVariances(
    stationId: string,
    filters?: VarianceFilter
  ): Promise<VarianceManagementItem[]> {
    let items = await apiClient.get<VarianceManagementItem[]>(
      `/variances${buildQueryString({ stationId })}`
    );
    if (filters?.sourceType && filters.sourceType.length > 0) {
      items = items.filter((v) => filters.sourceType!.includes(v.sourceType));
    }
    if (filters?.status && filters.status.length > 0) {
      items = items.filter((v) => filters.status!.includes(v.status));
    }
    if (filters?.severity && filters.severity.length > 0) {
      items = items.filter((v) => filters.severity!.includes(v.severity));
    }
    if (filters?.dateRange) {
      const start = new Date(filters.dateRange.start).getTime();
      const end = new Date(filters.dateRange.end).getTime();
      items = items.filter((v) => {
        const ts = new Date(v.detectedAt).getTime();
        return ts >= start && ts <= end;
      });
    }
    return items;
  }

  async getVariance(id: string): Promise<VarianceManagementItem | null> {
    try {
      return await apiClient.get<VarianceManagementItem>(`/variances/${id}`);
    } catch {
      return null;
    }
  }

  async startReview(id: string): Promise<void> {
    await apiClient.post(`/variances/${id}/start-review`);
  }

  async resolveVariance(id: string, resolutionNotes: string): Promise<void> {
    await apiClient.post(`/variances/${id}/resolve`, { resolutionNotes });
  }

  async dismissVariance(id: string, reason: string): Promise<void> {
    await apiClient.post(`/variances/${id}/dismiss`, { reason });
  }

  async getMetrics(stationId: string): Promise<VarianceMetrics> {
    return apiClient.get<VarianceMetrics>(
      `/variances/metrics${buildQueryString({ stationId })}`
    );
  }
}

export const MockVarianceManagementService: IVarianceManagementService =
  new FastAPIVarianceManagementService();
