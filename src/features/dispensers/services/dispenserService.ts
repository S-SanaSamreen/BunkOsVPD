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
import { apiClient, buildQueryString } from "@/lib/api/client";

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

export class FastAPIDispenserService implements IDispenserService {
  async getDispensers(stationId: string, filter?: DispenserFilter): Promise<FuelDispenser[]> {
    return apiClient.get<FuelDispenser[]>(
      `/stations/${stationId}/dispensers${buildQueryString({
        status: filter?.status,
        search: filter?.search,
      })}`
    );
  }

  async getDispenserById(stationId: string, dispenserId: string): Promise<FuelDispenser | null> {
    const items = await this.getDispensers(stationId);
    return items.find((d) => d.id === dispenserId) || null;
  }

  async createDispenser(stationId: string, data: DispenserFormData): Promise<FuelDispenser> {
    return apiClient.post<FuelDispenser>(`/stations/${stationId}/dispensers`, data);
  }

  async updateDispenser(
    stationId: string,
    dispenserId: string,
    data: DispenserFormData
  ): Promise<FuelDispenser> {
    return apiClient.put<FuelDispenser>(
      `/stations/${stationId}/dispensers/${dispenserId}`,
      data
    );
  }

  async updateDispenserStatus(
    stationId: string,
    dispenserId: string,
    status: BunkOSStatus
  ): Promise<FuelDispenser> {
    return apiClient.patch<FuelDispenser>(
      `/stations/${stationId}/dispensers/${dispenserId}/status`,
      { status }
    );
  }

  async addNozzle(
    stationId: string,
    dispenserId: string,
    data: NozzleFormData
  ): Promise<FuelNozzle> {
    return apiClient.post<FuelNozzle>(
      `/stations/${stationId}/dispensers/${dispenserId}/nozzles`,
      data
    );
  }

  async updateNozzle(
    stationId: string,
    dispenserId: string,
    nozzleId: string,
    data: NozzleFormData
  ): Promise<FuelNozzle> {
    return apiClient.put<FuelNozzle>(
      `/stations/${stationId}/dispensers/${dispenserId}/nozzles/${nozzleId}`,
      data
    );
  }

  async updateNozzleStatus(
    stationId: string,
    dispenserId: string,
    nozzleId: string,
    status: BunkOSStatus
  ): Promise<FuelNozzle> {
    return apiClient.patch<FuelNozzle>(
      `/stations/${stationId}/dispensers/${dispenserId}/nozzles/${nozzleId}/status`,
      { status }
    );
  }

  async getDispenserSummary(stationId: string): Promise<DispenserSummaryMetrics> {
    return apiClient.get<DispenserSummaryMetrics>(
      `/stations/${stationId}/dispensers/summary`
    );
  }

  async getAvailableFuelTypes(): Promise<FuelTypeRef[]> {
    return apiClient.get<FuelTypeRef[]>("/fuel-types");
  }
}

export const dispenserService: IDispenserService = new FastAPIDispenserService();
