import {
  FuelTank,
  TankFormData,
  TankFilter,
  TankSummaryMetrics,
  FuelTypeRef,
} from "@/types/tank";
import { BunkOSStatus } from "@/types/common";
import { mockFuelTanks } from "@/mocks/tanks/tankMockData";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

/**
 * Service contract for fuel tank configuration operations.
 * Decoupled from direct FastAPI endpoints.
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

/**
 * In-memory Mock implementation of ITankService.
 */
export class MockTankService implements ITankService {
  private tanks: FuelTank[] = JSON.parse(JSON.stringify(mockFuelTanks));
  private fuelTypes: FuelTypeRef[] = [...MOCK_FUEL_TYPES];

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getTanks(stationId: string, filter?: TankFilter): Promise<FuelTank[]> {
    await this.delay();
    let result = this.tanks.filter((t) => t.stationId === stationId);

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((t) => t.status === filter.status);
    }

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((t) => t.fuelType.id === filter.fuelTypeId);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.tankNumber.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.fuelType.name.toLowerCase().includes(q) ||
          t.fuelType.code.toLowerCase().includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async getTankById(stationId: string, tankId: string): Promise<FuelTank | null> {
    await this.delay(100);
    const item = this.tanks.find((t) => t.stationId === stationId && t.id === tankId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async createTank(stationId: string, data: TankFormData): Promise<FuelTank> {
    await this.delay(200);

    const duplicate = this.tanks.find(
      (t) =>
        t.stationId === stationId &&
        t.tankNumber.trim().toLowerCase() === data.tankNumber.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Tank identifier "${data.tankNumber}" is already in use at this station.`);
    }

    const fuelType = this.fuelTypes.find((ft) => ft.id === data.fuelTypeId);
    if (!fuelType) {
      throw new Error(`Fuel type with ID "${data.fuelTypeId}" not found.`);
    }

    const now = new Date().toISOString();
    const newTank: FuelTank = {
      id: `tnk-${stationId.replace("stn-", "")}-${String(Date.now()).slice(-4)}`,
      stationId,
      tankNumber: data.tankNumber.trim().toUpperCase(),
      name: data.name.trim(),
      capacity: Number(data.capacity),
      fuelType,
      operatingStatus: data.operatingStatus || "Open",
      status: data.status || "Active",
      createdAt: now,
      updatedAt: now,
    };

    this.tanks.push(newTank);
    return JSON.parse(JSON.stringify(newTank));
  }

  async updateTank(
    stationId: string,
    tankId: string,
    data: TankFormData
  ): Promise<FuelTank> {
    await this.delay(200);

    const index = this.tanks.findIndex((t) => t.stationId === stationId && t.id === tankId);
    if (index === -1) {
      throw new Error(`Tank with ID "${tankId}" not found at station "${stationId}".`);
    }

    const conflict = this.tanks.find(
      (t) =>
        t.stationId === stationId &&
        t.id !== tankId &&
        t.tankNumber.trim().toLowerCase() === data.tankNumber.trim().toLowerCase()
    );
    if (conflict) {
      throw new Error(`Tank identifier "${data.tankNumber}" is already used by another tank.`);
    }

    const fuelType = this.fuelTypes.find((ft) => ft.id === data.fuelTypeId);
    if (!fuelType) {
      throw new Error(`Fuel type with ID "${data.fuelTypeId}" not found.`);
    }

    const current = this.tanks[index];
    const updated: FuelTank = {
      ...current,
      tankNumber: data.tankNumber.trim().toUpperCase(),
      name: data.name.trim(),
      capacity: Number(data.capacity),
      fuelType,
      operatingStatus: data.operatingStatus || current.operatingStatus,
      status: data.status || current.status,
      updatedAt: new Date().toISOString(),
    };

    this.tanks[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async updateTankStatus(
    stationId: string,
    tankId: string,
    status: BunkOSStatus
  ): Promise<FuelTank> {
    await this.delay(150);

    const index = this.tanks.findIndex((t) => t.stationId === stationId && t.id === tankId);
    if (index === -1) {
      throw new Error(`Tank with ID "${tankId}" not found.`);
    }

    const current = this.tanks[index];
    const updated: FuelTank = {
      ...current,
      status,
      operatingStatus: status === "Inactive" ? "Closed" : "Open",
      updatedAt: new Date().toISOString(),
    };

    this.tanks[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async getTankSummary(stationId: string): Promise<TankSummaryMetrics> {
    await this.delay(50);
    const stationTanks = this.tanks.filter((t) => t.stationId === stationId);
    const totalTanks = stationTanks.length;
    const activeTanks = stationTanks.filter((t) => t.status === "Active").length;
    const inactiveTanks = stationTanks.filter((t) => t.status === "Inactive").length;
    const totalCapacity = stationTanks.reduce((acc, t) => acc + (t.capacity || 0), 0);

    const uniqueFuelTypeIds = new Set(stationTanks.map((t) => t.fuelType.id));
    const fuelTypesConfiguredCount = uniqueFuelTypeIds.size;

    return {
      totalTanks,
      activeTanks,
      inactiveTanks,
      totalCapacity,
      fuelTypesConfiguredCount,
    };
  }

  async getAvailableFuelTypes(): Promise<FuelTypeRef[]> {
    await this.delay(50);
    return [...this.fuelTypes];
  }
}

export const tankService: ITankService = new MockTankService();
