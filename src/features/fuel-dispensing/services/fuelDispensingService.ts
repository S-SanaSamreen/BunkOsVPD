import {
  FuelDispensingRecord,
  FuelDispensingFormData,
  FuelDispensingFilter,
  FuelDispensingSummaryMetrics,
} from "@/types/fuel-dispensing";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for Fuel Dispensing Operations.
 */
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

export class ApiFuelDispensingService implements IFuelDispensingService {
  async getRecords(filter?: FuelDispensingFilter): Promise<FuelDispensingRecord[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") params.set("shiftId", filter.shiftId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") params.set("fuelTypeId", filter.fuelTypeId);
    if (filter?.dispenserId && filter.dispenserId !== "ALL") params.set("dispenserId", filter.dispenserId);
    if (filter?.nozzleId && filter.nozzleId !== "ALL") params.set("nozzleId", filter.nozzleId);
    if (filter?.attendantId && filter.attendantId !== "ALL") params.set("attendantId", filter.attendantId);
    if (filter?.date && filter.date.trim()) params.set("date", filter.date.trim());
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    const qs = params.toString();
    return apiFetch<FuelDispensingRecord[]>(`/fuel-dispensing${qs ? `?${qs}` : ""}`);
  }

  async getRecordById(id: string): Promise<FuelDispensingRecord | null> {
    try {
      return await apiFetch<FuelDispensingRecord>(`/fuel-dispensing/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async getShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]> {
    return apiFetch<FuelDispensingRecord[]>(`/fuel-dispensing/shift/${encodeURIComponent(shiftId)}`);
  }

  async createOrUpdateRecord(
    data: FuelDispensingFormData,
    recordedBy: string
  ): Promise<FuelDispensingRecord> {
    return apiFetch<FuelDispensingRecord>("/fuel-dispensing", {
      method: "POST",
      body: JSON.stringify({ ...data, recordedBy }),
    });
  }

  async submitShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]> {
    return apiFetch<FuelDispensingRecord[]>(
      `/fuel-dispensing/shift/${encodeURIComponent(shiftId)}/submit`,
      { method: "PATCH" }
    );
  }

  async beginReview(shiftId: string): Promise<FuelDispensingRecord[]> {
    return apiFetch<FuelDispensingRecord[]>(
      `/fuel-dispensing/shift/${encodeURIComponent(shiftId)}/begin-review`,
      { method: "PATCH" }
    );
  }

  async reviewShiftRecords(
    shiftId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<FuelDispensingRecord[]> {
    return apiFetch<FuelDispensingRecord[]>(
      `/fuel-dispensing/shift/${encodeURIComponent(shiftId)}/review`,
      {
        method: "PATCH",
        body: JSON.stringify({ reviewedBy, reviewNotes }),
      }
    );
  }

  async getSummary(filter?: FuelDispensingFilter): Promise<FuelDispensingSummaryMetrics> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    const qs = params.toString();
    return apiFetch<FuelDispensingSummaryMetrics>(`/fuel-dispensing/summary${qs ? `?${qs}` : ""}`);
  }
}

export { ApiFuelDispensingService as MockFuelDispensingService };
export const fuelDispensingService: IFuelDispensingService = new ApiFuelDispensingService();
