import {
  FuelTank,
  TankFormData,
  TankFilter,
  TankSummaryMetrics,
  FuelTypeRef,
} from "@/types/tank";
import { BunkOSStatus } from "@/types/common";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface ITankService {
  getTanks(stationId: string, filter?: TankFilter): Promise<FuelTank[]>;
  getTankById(stationId: string, tankId: string): Promise<FuelTank | null>;
  createTank(stationId: string, data: TankFormData): Promise<FuelTank>;
  updateTank(stationId: string, tankId: string, data: TankFormData): Promise<FuelTank>;
  updateTankStatus(stationId: string, tankId: string, status: BunkOSStatus): Promise<FuelTank>;
  getTankSummary(stationId: string): Promise<TankSummaryMetrics>;
  getAvailableFuelTypes(): Promise<FuelTypeRef[]>;
}

export class FastAPITankService implements ITankService {
  async getTanks(stationId: string, filter?: TankFilter): Promise<FuelTank[]> {
    return apiClient.get<FuelTank[]>(
      `/stations/${stationId}/tanks${buildQueryString({
        status: filter?.status,
        fuelTypeId: filter?.fuelTypeId,
        search: filter?.search,
      })}`
    );
  }

  async getTankById(stationId: string, tankId: string): Promise<FuelTank | null> {
    const tanks = await this.getTanks(stationId);
    return tanks.find((t) => t.id === tankId) || null;
  }

  async createTank(stationId: string, data: TankFormData): Promise<FuelTank> {
    return apiClient.post<FuelTank>(`/stations/${stationId}/tanks`, data);
  }

  async updateTank(
    stationId: string,
    tankId: string,
    data: TankFormData
  ): Promise<FuelTank> {
    return apiClient.put<FuelTank>(`/stations/${stationId}/tanks/${tankId}`, data);
  }

  async updateTankStatus(
    stationId: string,
    tankId: string,
    status: BunkOSStatus
  ): Promise<FuelTank> {
    return apiClient.patch<FuelTank>(
      `/stations/${stationId}/tanks/${tankId}/status`,
      { status }
    );
  }

  async getTankSummary(stationId: string): Promise<TankSummaryMetrics> {
    return apiClient.get<TankSummaryMetrics>(`/stations/${stationId}/tanks/summary`);
  }

  async getAvailableFuelTypes(): Promise<FuelTypeRef[]> {
    return apiClient.get<FuelTypeRef[]>("/fuel-types");
  }
}

export const tankService: ITankService = new FastAPITankService();
