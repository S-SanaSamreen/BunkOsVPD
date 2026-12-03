import {
  MaintenanceRecord,
  MaintenanceFilter,
  MaintenanceSummaryMetrics,
} from "@/types/maintenance";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface IMaintenanceService {
  getMaintenanceRecords(filter?: MaintenanceFilter): Promise<MaintenanceRecord[]>;
  getMaintenanceById(id: string): Promise<MaintenanceRecord | null>;
  createMaintenance(data: Partial<MaintenanceRecord>, userId: string, dealerId: string): Promise<MaintenanceRecord>;
  assignMaintenance(id: string, assignedTo: string): Promise<MaintenanceRecord>;
  startMaintenance(id: string): Promise<MaintenanceRecord>;
  completeMaintenance(id: string, notes: string): Promise<MaintenanceRecord>;
  verifyMaintenance(id: string, verifiedBy: string, notes?: string): Promise<MaintenanceRecord>;
  returnToInProgress(id: string, notes: string): Promise<MaintenanceRecord>;
  closeMaintenance(id: string): Promise<MaintenanceRecord>;
  getSummaryMetrics(dealerId: string, stationId?: string): Promise<MaintenanceSummaryMetrics>;
}

class ApiMaintenanceService implements IMaintenanceService {
  async getMaintenanceRecords(filter?: MaintenanceFilter): Promise<MaintenanceRecord[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.priority && filter.priority !== "ALL") params.set("priority", filter.priority);
    if (filter?.assetType && filter.assetType !== "ALL") params.set("assetType", filter.assetType);
    if (filter?.search) params.set("search", filter.search);
    const qs = params.toString();
    return apiFetch<MaintenanceRecord[]>(`/maintenance${qs ? `?${qs}` : ""}`);
  }

  async getMaintenanceById(id: string): Promise<MaintenanceRecord | null> {
    try {
      return await apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async createMaintenance(
    data: Partial<MaintenanceRecord>,
    userId: string,
    dealerId: string
  ): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>("/maintenance", {
      method: "POST",
      body: JSON.stringify({ ...data, userId, dealerId }),
    });
  }

  async assignMaintenance(id: string, assignedTo: string): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}/assign`, {
      method: "PATCH",
      body: JSON.stringify({ assignedTo }),
    });
  }

  async startMaintenance(id: string): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}/start`, {
      method: "PATCH",
    });
  }

  async completeMaintenance(id: string, notes: string): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}/complete`, {
      method: "PATCH",
      body: JSON.stringify({ notes }),
    });
  }

  async verifyMaintenance(
    id: string,
    verifiedBy: string,
    notes?: string
  ): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ verifiedBy, notes }),
    });
  }

  async returnToInProgress(id: string, notes: string): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}/return`, {
      method: "PATCH",
      body: JSON.stringify({ notes }),
    });
  }

  async closeMaintenance(id: string): Promise<MaintenanceRecord> {
    return apiFetch<MaintenanceRecord>(`/maintenance/${encodeURIComponent(id)}/close`, {
      method: "PATCH",
    });
  }

  async getSummaryMetrics(dealerId: string, stationId?: string): Promise<MaintenanceSummaryMetrics> {
    const params = new URLSearchParams({ dealerId });
    if (stationId) params.set("stationId", stationId);
    return apiFetch<MaintenanceSummaryMetrics>(`/maintenance/summary?${params.toString()}`);
  }
}

export const MockMaintenanceService = new ApiMaintenanceService();
