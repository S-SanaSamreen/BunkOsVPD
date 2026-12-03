import {
  FuelDispenser,
  FuelNozzle,
  DispenserFormData,
  NozzleFormData,
  DispenserFilter,
  DispenserSummaryMetrics,
  FuelTypeRef,
} from "@/types/dispenser";
import { BunkOSStatus } from "@/types/common";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for Dispenser & Nozzle configuration operations.
 */
export interface IDispenserService {
  getDispensers(stationId: string, filter?: DispenserFilter): Promise<FuelDispenser[]>;
  getDispenserById(stationId: string, dispenserId: string): Promise<FuelDispenser | null>;
  createDispenser(stationId: string, data: DispenserFormData): Promise<FuelDispenser>;
  updateDispenser(stationId: string, dispenserId: string, data: DispenserFormData): Promise<FuelDispenser>;
  updateDispenserStatus(stationId: string, dispenserId: string, status: BunkOSStatus): Promise<FuelDispenser>;
  addNozzle(stationId: string, dispenserId: string, data: NozzleFormData): Promise<FuelNozzle>;
  updateNozzle(stationId: string, dispenserId: string, nozzleId: string, data: NozzleFormData): Promise<FuelNozzle>;
  updateNozzleStatus(stationId: string, dispenserId: string, nozzleId: string, status: BunkOSStatus): Promise<FuelNozzle>;
  getDispenserSummary(stationId: string): Promise<DispenserSummaryMetrics>;
  getAvailableFuelTypes(): Promise<FuelTypeRef[]>;
}

export class ApiDispenserService implements IDispenserService {
  async getDispensers(stationId: string, filter?: DispenserFilter): Promise<FuelDispenser[]> {
    const params = new URLSearchParams({ stationId });
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    return apiFetch<FuelDispenser[]>(`/dispensers?${params.toString()}`);
  }

  async getDispenserById(stationId: string, dispenserId: string): Promise<FuelDispenser | null> {
    try {
      const params = new URLSearchParams({ stationId });
      return await apiFetch<FuelDispenser>(
        `/dispensers/${encodeURIComponent(dispenserId)}?${params.toString()}`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async createDispenser(stationId: string, data: DispenserFormData): Promise<FuelDispenser> {
    return apiFetch<FuelDispenser>("/dispensers", {
      method: "POST",
      body: JSON.stringify({ ...data, stationId }),
    });
  }

  async updateDispenser(
    stationId: string,
    dispenserId: string,
    data: DispenserFormData
  ): Promise<FuelDispenser> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelDispenser>(
      `/dispensers/${encodeURIComponent(dispenserId)}?${params.toString()}`,
      {
        method: "PUT",
        body: JSON.stringify({ ...data, stationId }),
      }
    );
  }

  async updateDispenserStatus(
    stationId: string,
    dispenserId: string,
    status: BunkOSStatus
  ): Promise<FuelDispenser> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelDispenser>(
      `/dispensers/${encodeURIComponent(dispenserId)}/status?${params.toString()}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  }

  async addNozzle(stationId: string, dispenserId: string, data: NozzleFormData): Promise<FuelNozzle> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelNozzle>(
      `/dispensers/${encodeURIComponent(dispenserId)}/nozzles?${params.toString()}`,
      {
        method: "POST",
        body: JSON.stringify({ ...data, stationId }),
      }
    );
  }

  async updateNozzle(
    stationId: string,
    dispenserId: string,
    nozzleId: string,
    data: NozzleFormData
  ): Promise<FuelNozzle> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelNozzle>(
      `/dispensers/${encodeURIComponent(dispenserId)}/nozzles/${encodeURIComponent(nozzleId)}?${params.toString()}`,
      {
        method: "PUT",
        body: JSON.stringify({ ...data, stationId }),
      }
    );
  }

  async updateNozzleStatus(
    stationId: string,
    dispenserId: string,
    nozzleId: string,
    status: BunkOSStatus
  ): Promise<FuelNozzle> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelNozzle>(
      `/dispensers/${encodeURIComponent(dispenserId)}/nozzles/${encodeURIComponent(nozzleId)}/status?${params.toString()}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  }

  async getDispenserSummary(stationId: string): Promise<DispenserSummaryMetrics> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<DispenserSummaryMetrics>(`/dispensers/summary?${params.toString()}`);
  }

  async getAvailableFuelTypes(): Promise<FuelTypeRef[]> {
    return apiFetch<FuelTypeRef[]>("/dispensers/fuel-types");
  }
}

export { ApiDispenserService as MockDispenserService };
export const dispenserService: IDispenserService = new ApiDispenserService();
