import {
  FuelTank,
  TankFormData,
  TankFilter,
  TankSummaryMetrics,
  FuelTypeRef,
} from "@/types/tank";
import { BunkOSStatus } from "@/types/common";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for fuel tank configuration operations.
 */
export interface ITankService {
  getTanks(stationId: string, filter?: TankFilter): Promise<FuelTank[]>;
  getTankById(stationId: string, tankId: string): Promise<FuelTank | null>;
  createTank(stationId: string, data: TankFormData): Promise<FuelTank>;
  updateTank(stationId: string, tankId: string, data: TankFormData): Promise<FuelTank>;
  updateTankStatus(stationId: string, tankId: string, status: BunkOSStatus): Promise<FuelTank>;
  getTankSummary(stationId: string): Promise<TankSummaryMetrics>;
  getAvailableFuelTypes(): Promise<FuelTypeRef[]>;
}

export class ApiTankService implements ITankService {
  async getTanks(stationId: string, filter?: TankFilter): Promise<FuelTank[]> {
    const params = new URLSearchParams({ stationId });
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") params.set("fuelTypeId", filter.fuelTypeId);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    return apiFetch<FuelTank[]>(`/tanks?${params.toString()}`);
  }

  async getTankById(stationId: string, tankId: string): Promise<FuelTank | null> {
    try {
      const params = new URLSearchParams({ stationId });
      return await apiFetch<FuelTank>(`/tanks/${encodeURIComponent(tankId)}?${params.toString()}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async createTank(stationId: string, data: TankFormData): Promise<FuelTank> {
    return apiFetch<FuelTank>("/tanks", {
      method: "POST",
      body: JSON.stringify({ ...data, stationId }),
    });
  }

  async updateTank(
    stationId: string,
    tankId: string,
    data: TankFormData
  ): Promise<FuelTank> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelTank>(`/tanks/${encodeURIComponent(tankId)}?${params.toString()}`, {
      method: "PUT",
      body: JSON.stringify({ ...data, stationId }),
    });
  }

  async updateTankStatus(
    stationId: string,
    tankId: string,
    status: BunkOSStatus
  ): Promise<FuelTank> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<FuelTank>(`/tanks/${encodeURIComponent(tankId)}/status?${params.toString()}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getTankSummary(stationId: string): Promise<TankSummaryMetrics> {
    const params = new URLSearchParams({ stationId });
    return apiFetch<TankSummaryMetrics>(`/tanks/summary?${params.toString()}`);
  }

  async getAvailableFuelTypes(): Promise<FuelTypeRef[]> {
    return apiFetch<FuelTypeRef[]>("/tanks/fuel-types");
  }
}

export { ApiTankService as MockTankService };
export const tankService: ITankService = new ApiTankService();
