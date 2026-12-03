import {
  FuelDispensingRecord,
  FuelDispensingFormData,
  FuelDispensingFilter,
  FuelDispensingSummaryMetrics,
} from "@/types/fuel-dispensing";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IFuelDispensingService {
  getRecords(filter?: FuelDispensingFilter): Promise<FuelDispensingRecord[]>;
  getRecordById(id: string): Promise<FuelDispensingRecord | null>;
  getShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]>;
  createOrUpdateRecord(
    data: FuelDispensingFormData,
    recordedBy: string
  ): Promise<FuelDispensingRecord>;
  submitShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]>;
  beginReview(shiftId: string): Promise<FuelDispensingRecord[]>;
  reviewShiftRecords(
    shiftId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<FuelDispensingRecord[]>;
  getSummary(filter?: FuelDispensingFilter): Promise<FuelDispensingSummaryMetrics>;
}

export class FastAPIFuelDispensingService implements IFuelDispensingService {
  async getRecords(filter?: FuelDispensingFilter): Promise<FuelDispensingRecord[]> {
    let result = await apiClient.get<FuelDispensingRecord[]>(
      `/fuel-dispensing${buildQueryString({
        stationId: filter?.stationId,
        shiftId: filter?.shiftId,
        status: filter?.status,
      })}`
    );

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((r) => r.fuelType.id === filter.fuelTypeId);
    }
    if (filter?.dispenserId && filter.dispenserId !== "ALL") {
      result = result.filter((r) => r.dispenserId === filter.dispenserId);
    }
    if (filter?.nozzleId && filter.nozzleId !== "ALL") {
      result = result.filter((r) => r.nozzleId === filter.nozzleId);
    }
    if (filter?.attendantId && filter.attendantId !== "ALL") {
      result = result.filter((r) => r.recordedBy === filter.attendantId);
    }
    if (filter?.date && filter.date.trim()) {
      result = result.filter((r) => r.recordedAt.startsWith(filter.date!));
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.shiftId.toLowerCase().includes(q) ||
          r.nozzleId.toLowerCase().includes(q) ||
          r.dispenserId.toLowerCase().includes(q) ||
          r.fuelType.name.toLowerCase().includes(q) ||
          r.fuelType.code.toLowerCase().includes(q) ||
          r.notes?.toLowerCase().includes(q) ||
          r.reviewNotes?.toLowerCase().includes(q)
      );
    }

    return result;
  }

  async getRecordById(id: string): Promise<FuelDispensingRecord | null> {
    try {
      return await apiClient.get<FuelDispensingRecord>(`/fuel-dispensing/${id}`);
    } catch {
      return null;
    }
  }

  async getShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]> {
    return this.getRecords({ shiftId });
  }

  async createOrUpdateRecord(
    data: FuelDispensingFormData,
    _recordedBy: string
  ): Promise<FuelDispensingRecord> {
    return apiClient.put<FuelDispensingRecord>("/fuel-dispensing", data);
  }

  async submitShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]> {
    return apiClient.post<FuelDispensingRecord[]>(`/fuel-dispensing/shifts/${shiftId}/submit`);
  }

  async beginReview(shiftId: string): Promise<FuelDispensingRecord[]> {
    return apiClient.post<FuelDispensingRecord[]>(
      `/fuel-dispensing/shifts/${shiftId}/begin-review`
    );
  }

  async reviewShiftRecords(
    shiftId: string,
    _reviewedBy: string,
    reviewNotes?: string
  ): Promise<FuelDispensingRecord[]> {
    return apiClient.post<FuelDispensingRecord[]>(`/fuel-dispensing/shifts/${shiftId}/review`, {
      reviewNotes,
    });
  }

  async getSummary(filter?: FuelDispensingFilter): Promise<FuelDispensingSummaryMetrics> {
    return apiClient.get<FuelDispensingSummaryMetrics>(
      `/fuel-dispensing/summary${buildQueryString({ stationId: filter?.stationId })}`
    );
  }
}

export const fuelDispensingService: IFuelDispensingService = new FastAPIFuelDispensingService();
