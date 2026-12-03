import {
  VarianceManagementItem,
  VarianceFilter,
  VarianceMetrics,
} from "@/types/variance-management";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface IVarianceManagementService {
  getVariances(stationId: string, filters?: VarianceFilter): Promise<VarianceManagementItem[]>;
  getVariance(id: string): Promise<VarianceManagementItem | null>;
  startReview(id: string): Promise<void>;
  resolveVariance(id: string, resolutionNotes: string): Promise<void>;
  dismissVariance(id: string, reason: string): Promise<void>;
  getMetrics(stationId: string): Promise<VarianceMetrics>;
}

class ApiVarianceManagementService implements IVarianceManagementService {
  async getVariances(
    stationId: string,
    filters?: VarianceFilter
  ): Promise<VarianceManagementItem[]> {
    const params = new URLSearchParams({ stationId });
    filters?.status?.forEach((s) => params.append("status", s));
    filters?.sourceType?.forEach((st) => params.append("sourceType", st));
    filters?.severity?.forEach((sev) => params.append("severity", sev));
    return apiFetch<VarianceManagementItem[]>(`/variances?${params.toString()}`);
  }

  async getVariance(id: string): Promise<VarianceManagementItem | null> {
    try {
      return await apiFetch<VarianceManagementItem>(`/variances/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async startReview(id: string): Promise<void> {
    await apiFetch<VarianceManagementItem>(`/variances/${encodeURIComponent(id)}/review`, {
      method: "PATCH",
    });
  }

  async resolveVariance(id: string, resolutionNotes: string): Promise<void> {
    await apiFetch<VarianceManagementItem>(`/variances/${encodeURIComponent(id)}/resolve`, {
      method: "PATCH",
      body: JSON.stringify({ resolutionNotes }),
    });
  }

  async dismissVariance(id: string, reason: string): Promise<void> {
    await apiFetch<VarianceManagementItem>(`/variances/${encodeURIComponent(id)}/dismiss`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  }

  async getMetrics(stationId: string): Promise<VarianceMetrics> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<VarianceMetrics>(`/variances/metrics?${params.toString()}`);
  }
}

export const MockVarianceManagementService = new ApiVarianceManagementService();
