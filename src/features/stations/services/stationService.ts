import {
  FuelStation,
  StationFormData,
  StationFilter,
  StationSummaryMetrics,
} from "@/types/station";
import { BunkOSStatus } from "@/types/common";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IStationService {
  getStations(filter?: StationFilter): Promise<FuelStation[]>;
  getStationById(id: string): Promise<FuelStation | null>;
  createStation(data: StationFormData): Promise<FuelStation>;
  updateStation(id: string, data: StationFormData): Promise<FuelStation>;
  updateStationStatus(id: string, status: BunkOSStatus): Promise<FuelStation>;
  getStationSummary(): Promise<StationSummaryMetrics>;
}

export class FastAPIStationService implements IStationService {
  async getStations(filter?: StationFilter): Promise<FuelStation[]> {
    return apiClient.get<FuelStation[]>(
      `/stations${buildQueryString({
        status: filter?.status,
        city: filter?.city,
        search: filter?.search,
      })}`
    );
  }

  async getStationById(id: string): Promise<FuelStation | null> {
    try {
      return await apiClient.get<FuelStation>(`/stations/${id}`);
    } catch {
      return null;
    }
  }

  async createStation(data: StationFormData): Promise<FuelStation> {
    return apiClient.post<FuelStation>("/stations", data);
  }

  async updateStation(id: string, data: StationFormData): Promise<FuelStation> {
    return apiClient.put<FuelStation>(`/stations/${id}`, data);
  }

  async updateStationStatus(id: string, status: BunkOSStatus): Promise<FuelStation> {
    return apiClient.patch<FuelStation>(`/stations/${id}/status`, { status });
  }

  async getStationSummary(): Promise<StationSummaryMetrics> {
    return apiClient.get<StationSummaryMetrics>("/stations/summary-metrics");
  }
}

export const stationService: IStationService = new FastAPIStationService();
