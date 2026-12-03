import {
  MaintenanceRecord,
  MaintenanceFilter,
  MaintenanceSummaryMetrics,
} from "@/types/maintenance";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IMaintenanceService {
  getMaintenanceRecords(filter?: MaintenanceFilter): Promise<MaintenanceRecord[]>;
  getMaintenanceById(id: string): Promise<MaintenanceRecord | null>;
  createMaintenance(
    data: Partial<MaintenanceRecord>,
    userId: string,
    dealerId: string
  ): Promise<MaintenanceRecord>;
  assignMaintenance(id: string, assignedTo: string): Promise<MaintenanceRecord>;
  startMaintenance(id: string): Promise<MaintenanceRecord>;
  completeMaintenance(id: string, notes: string): Promise<MaintenanceRecord>;
  verifyMaintenance(
    id: string,
    verifiedBy: string,
    notes?: string
  ): Promise<MaintenanceRecord>;
  returnToInProgress(id: string, notes: string): Promise<MaintenanceRecord>;
  closeMaintenance(id: string): Promise<MaintenanceRecord>;
  getSummaryMetrics(dealerId: string, stationId?: string): Promise<MaintenanceSummaryMetrics>;
}

class FastAPIMaintenanceService implements IMaintenanceService {
  async getMaintenanceRecords(filter?: MaintenanceFilter): Promise<MaintenanceRecord[]> {
    return apiClient.get<MaintenanceRecord[]>(
      `/maintenance${buildQueryString({
        stationId: filter?.stationId,
        status: filter?.status,
        priority: filter?.priority,
        assetType: filter?.assetType,
        search: filter?.search,
      })}`
    );
  }

  async getMaintenanceById(id: string): Promise<MaintenanceRecord | null> {
    try {
      return await apiClient.get<MaintenanceRecord>(`/maintenance/${id}`);
    } catch {
      return null;
    }
  }

  async createMaintenance(
    data: Partial<MaintenanceRecord>,
    _userId: string,
    _dealerId: string
  ): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>("/maintenance", {
      stationId: data.stationId,
      assetType: data.assetType,
      assetId: data.assetId,
      assetName: data.assetName,
      title: data.title,
      description: data.description,
      priority: data.priority,
    });
  }

  async assignMaintenance(id: string, assignedTo: string): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>(`/maintenance/${id}/assign`, { assignedTo });
  }

  async startMaintenance(id: string): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>(`/maintenance/${id}/start`);
  }

  async completeMaintenance(id: string, notes: string): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>(`/maintenance/${id}/complete`, {
      completionNotes: notes,
      notes,
    });
  }

  async verifyMaintenance(
    id: string,
    _verifiedBy: string,
    notes?: string
  ): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>(`/maintenance/${id}/verify`, {
      verificationNotes: notes,
      notes,
    });
  }

  async returnToInProgress(id: string, notes: string): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>(`/maintenance/${id}/return`, { notes });
  }

  async closeMaintenance(id: string): Promise<MaintenanceRecord> {
    return apiClient.post<MaintenanceRecord>(`/maintenance/${id}/close`);
  }

  async getSummaryMetrics(
    _dealerId: string,
    stationId?: string
  ): Promise<MaintenanceSummaryMetrics> {
    return apiClient.get<MaintenanceSummaryMetrics>(
      `/maintenance/summary${buildQueryString({ stationId })}`
    );
  }
}

export const MockMaintenanceService: IMaintenanceService = new FastAPIMaintenanceService();
