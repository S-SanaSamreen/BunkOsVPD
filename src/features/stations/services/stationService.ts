import {
  FuelStation,
  StationFormData,
  StationFilter,
  StationSummaryMetrics,
} from "@/types/station";
import { BunkOSStatus } from "@/types/common";
import { mockFuelStations } from "@/mocks/stations/stationMockData";

/**
 * Service contract for fuel station management operations.
 * Decouples the UI layer from future FastAPI endpoints.
 */
export interface IStationService {
  getStations(filter?: StationFilter): Promise<FuelStation[]>;
  getStationById(id: string): Promise<FuelStation | null>;
  createStation(data: StationFormData): Promise<FuelStation>;
  updateStation(id: string, data: StationFormData): Promise<FuelStation>;
  updateStationStatus(id: string, status: BunkOSStatus): Promise<FuelStation>;
  getStationSummary(): Promise<StationSummaryMetrics>;
}

/**
 * In-memory Mock implementation of IStationService.
 * Simulates network latency and validation rules for local development.
 */
export class MockStationService implements IStationService {
  private stations: FuelStation[] = [...mockFuelStations];

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getStations(filter?: StationFilter): Promise<FuelStation[]> {
    await this.delay();
    let result = [...this.stations];

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((s) => s.status === filter.status);
    }

    if (filter?.city && filter.city.trim()) {
      const cityLower = filter.city.toLowerCase();
      result = result.filter((s) => s.city.toLowerCase().includes(cityLower));
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.state.toLowerCase().includes(q)
      );
    }

    return result;
  }

  async getStationById(id: string): Promise<FuelStation | null> {
    await this.delay(100);
    const station = this.stations.find((s) => s.id === id);
    return station ? { ...station } : null;
  }

  async createStation(data: StationFormData): Promise<FuelStation> {
    await this.delay(200);

    // Validate unique station code
    const existingCode = this.stations.find(
      (s) => s.code.toLowerCase() === data.code.trim().toLowerCase()
    );
    if (existingCode) {
      throw new Error(`Station code "${data.code}" is already in use.`);
    }

    const now = new Date().toISOString();
    const newStation: FuelStation = {
      id: `stn-${String(this.stations.length + 1).padStart(2, "0")}`,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      dealerId: "dealer-01",
      dealerName: "Vikramaditya Rao",
      status: data.status || "Active",
      operatingStatus: data.operatingStatus || "Open",
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      postalCode: data.postalCode.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || undefined,
      timezone: "Asia/Kolkata",
      dispenserCount: 0,
      nozzleCount: 0,
      tankCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.stations.unshift(newStation);
    return { ...newStation };
  }

  async updateStation(id: string, data: StationFormData): Promise<FuelStation> {
    await this.delay(200);

    const index = this.stations.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Station with ID "${id}" not found.`);
    }

    // Check code uniqueness if changed
    const codeConflict = this.stations.find(
      (s) => s.id !== id && s.code.toLowerCase() === data.code.trim().toLowerCase()
    );
    if (codeConflict) {
      throw new Error(`Station code "${data.code}" is already used by another station.`);
    }

    const current = this.stations[index];
    const updatedStation: FuelStation = {
      ...current,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      postalCode: data.postalCode.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || undefined,
      operatingStatus: data.operatingStatus || current.operatingStatus,
      status: data.status || current.status,
      updatedAt: new Date().toISOString(),
    };

    this.stations[index] = updatedStation;
    return { ...updatedStation };
  }

  async updateStationStatus(id: string, status: BunkOSStatus): Promise<FuelStation> {
    await this.delay(150);

    const index = this.stations.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Station with ID "${id}" not found.`);
    }

    const current = this.stations[index];
    const updatedStation: FuelStation = {
      ...current,
      status,
      operatingStatus: status === "Inactive" ? "Closed" : "Open",
      updatedAt: new Date().toISOString(),
    };

    this.stations[index] = updatedStation;
    return { ...updatedStation };
  }

  async getStationSummary(): Promise<StationSummaryMetrics> {
    await this.delay(50);
    const totalStations = this.stations.length;
    const activeStations = this.stations.filter((s) => s.status === "Active").length;
    const inactiveStations = this.stations.filter((s) => s.status === "Inactive").length;
    const totalDispensers = this.stations.reduce((acc, s) => acc + (s.dispenserCount || 0), 0);
    const totalTanks = this.stations.reduce((acc, s) => acc + (s.tankCount || 0), 0);

    return {
      totalStations,
      activeStations,
      inactiveStations,
      totalDispensers,
      totalTanks,
    };
  }
}

/**
 * Default singleton instance of the station service.
 */
export const stationService: IStationService = new MockStationService();
