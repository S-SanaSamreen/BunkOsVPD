import {
  AttendantVerificationItem,
  VerificationFilter,
  VerificationMetrics,
} from "@/types/attendant-verification";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface IAttendantVerificationService {
  getVerificationQueue(stationId: string, filters?: VerificationFilter): Promise<AttendantVerificationItem[]>;
  getVerificationItem(id: string): Promise<AttendantVerificationItem | null>;
  verifyItem(id: string, notes?: string): Promise<void>;
  returnItemForCorrection(id: string, reason: string): Promise<void>;
  getMetrics(stationId: string): Promise<VerificationMetrics>;
}

class ApiAttendantVerificationService implements IAttendantVerificationService {
  async getVerificationQueue(
    stationId: string,
    filters?: VerificationFilter
  ): Promise<AttendantVerificationItem[]> {
    const params = new URLSearchParams({ stationId });
    filters?.status?.forEach((s) => params.append("status", s));
    filters?.type?.forEach((t) => params.append("type", t));
    if (filters?.attendantId) params.set("attendantId", filters.attendantId);
    return apiFetch<AttendantVerificationItem[]>(`/verifications?${params.toString()}`);
  }

  async getVerificationItem(id: string): Promise<AttendantVerificationItem | null> {
    try {
      return await apiFetch<AttendantVerificationItem>(`/verifications/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async verifyItem(id: string, notes?: string): Promise<void> {
    await apiFetch<AttendantVerificationItem>(`/verifications/${encodeURIComponent(id)}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ notes }),
    });
  }

  async returnItemForCorrection(id: string, reason: string): Promise<void> {
    await apiFetch<AttendantVerificationItem>(`/verifications/${encodeURIComponent(id)}/return`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  }

  async getMetrics(stationId: string): Promise<VerificationMetrics> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<VerificationMetrics>(`/verifications/metrics?${params.toString()}`);
  }
}

export const MockAttendantVerificationService = new ApiAttendantVerificationService();
