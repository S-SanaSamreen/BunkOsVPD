import {
  FuelStation,
  StationFormData,
  StationFilter,
  StationSummaryMetrics,
} from "@/types/station";
import { BunkOSStatus } from "@/types/common";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for fuel station management operations.
 */
export interface IStationService {
  getStations(filter?: StationFilter): Promise<FuelStation[]>;
  getStationById(id: string): Promise<FuelStation | null>;
  createStation(data: StationFormData): Promise<FuelStation>;
  updateStation(id: string, data: StationFormData): Promise<FuelStation>;
  updateStationStatus(id: string, status: BunkOSStatus): Promise<FuelStation>;
  getStationSummary(): Promise<StationSummaryMetrics>;
}

export class ApiStationService implements IStationService {
  async getStations(filter?: StationFilter): Promise<FuelStation[]> {
    const params = new URLSearchParams();
    if (filter?.status && filter.status !== "ALL") {
      params.set("status", filter.status);
    }
    if (filter?.city && filter.city.trim()) {
      params.set("city", filter.city.trim());
    }
    if (filter?.search && filter.search.trim()) {
      params.set("search", filter.search.trim());
    }
    const qs = params.toString();
    return apiFetch<FuelStation[]>(`/stations${qs ? `?${qs}` : ""}`);
  }

  async getStationById(id: string): Promise<FuelStation | null> {
    try {
      return await apiFetch<FuelStation>(`/stations/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async createStation(data: StationFormData): Promise<FuelStation> {
    return apiFetch<FuelStation>("/stations", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateStation(id: string, data: StationFormData): Promise<FuelStation> {
    return apiFetch<FuelStation>(`/stations/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async updateStationStatus(id: string, status: BunkOSStatus): Promise<FuelStation> {
    return apiFetch<FuelStation>(`/stations/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getStationSummary(): Promise<StationSummaryMetrics> {
    return apiFetch<StationSummaryMetrics>("/stations/summary");
  }
}

export { ApiStationService as MockStationService };
export const stationService: IStationService = new ApiStationService();
