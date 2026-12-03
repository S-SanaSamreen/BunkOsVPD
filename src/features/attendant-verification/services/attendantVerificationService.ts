import {
  AttendantVerificationItem,
  VerificationFilter,
  VerificationMetrics,
} from "@/types/attendant-verification";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IAttendantVerificationService {
  getVerificationQueue(
    stationId: string,
    filters?: VerificationFilter
  ): Promise<AttendantVerificationItem[]>;
  getVerificationItem(id: string): Promise<AttendantVerificationItem | null>;
  verifyItem(id: string, notes?: string): Promise<void>;
  returnItemForCorrection(id: string, reason: string): Promise<void>;
  getMetrics(stationId: string): Promise<VerificationMetrics>;
}

class FastAPIAttendantVerificationService implements IAttendantVerificationService {
  async getVerificationQueue(
    stationId: string,
    filters?: VerificationFilter
  ): Promise<AttendantVerificationItem[]> {
    let items = await apiClient.get<AttendantVerificationItem[]>(
      `/verification-queue${buildQueryString({ stationId })}`
    );
    if (filters?.type && filters.type.length > 0) {
      items = items.filter((item) => filters.type!.includes(item.type));
    }
    if (filters?.status && filters.status.length > 0) {
      items = items.filter((item) => filters.status!.includes(item.status));
    }
    if (filters?.attendantId && filters.attendantId !== "ALL") {
      items = items.filter((item) => item.attendantId === filters.attendantId);
    }
    if (filters?.dateRange) {
      const start = new Date(filters.dateRange.start).getTime();
      const end = new Date(filters.dateRange.end).getTime();
      items = items.filter((item) => {
        const ts = new Date(item.submittedAt).getTime();
        return ts >= start && ts <= end;
      });
    }
    return items;
  }

  async getVerificationItem(id: string): Promise<AttendantVerificationItem | null> {
    try {
      return await apiClient.get<AttendantVerificationItem>(`/verification-queue/${id}`);
    } catch {
      return null;
    }
  }

  async verifyItem(id: string, notes?: string): Promise<void> {
    await apiClient.post(`/verification-queue/${id}/verify`, { notes });
  }

  async returnItemForCorrection(id: string, reason: string): Promise<void> {
    await apiClient.post(`/verification-queue/${id}/return`, { reason });
  }

  async getMetrics(stationId: string): Promise<VerificationMetrics> {
    return apiClient.get<VerificationMetrics>(
      `/verification-queue/metrics${buildQueryString({ stationId })}`
    );
  }
}

export const MockAttendantVerificationService: IAttendantVerificationService =
  new FastAPIAttendantVerificationService();
