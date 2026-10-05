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
import { mockFuelDispensers, MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

/**
 * Service contract for Dispenser & Nozzle configuration operations.
 * Decoupled from direct FastAPI endpoints.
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

/**
 * In-memory Mock implementation of IDispenserService.
 */
export class MockDispenserService implements IDispenserService {
  private dispensers: FuelDispenser[] = JSON.parse(JSON.stringify(mockFuelDispensers));
  private fuelTypes: FuelTypeRef[] = [...MOCK_FUEL_TYPES];

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getDispensers(stationId: string, filter?: DispenserFilter): Promise<FuelDispenser[]> {
    await this.delay();
    let result = this.dispensers.filter((d) => d.stationId === stationId);

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((d) => d.status === filter.status);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (d) =>
          d.dispenserNumber.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.makeModel?.toLowerCase().includes(q) ||
          d.nozzles.some(
            (nz) =>
              nz.nozzleNumber.toLowerCase().includes(q) ||
              nz.fuelType.name.toLowerCase().includes(q) ||
              nz.fuelType.code.toLowerCase().includes(q)
          )
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async getDispenserById(stationId: string, dispenserId: string): Promise<FuelDispenser | null> {
    await this.delay(100);
    const item = this.dispensers.find((d) => d.stationId === stationId && d.id === dispenserId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async createDispenser(stationId: string, data: DispenserFormData): Promise<FuelDispenser> {
    await this.delay(200);

    const duplicate = this.dispensers.find(
      (d) =>
        d.stationId === stationId &&
        d.dispenserNumber.trim().toLowerCase() === data.dispenserNumber.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Dispenser identifier "${data.dispenserNumber}" is already in use at this station.`);
    }

    const now = new Date().toISOString();
    const newDispenser: FuelDispenser = {
      id: `dsp-${stationId.replace("stn-", "")}-${String(Date.now()).slice(-4)}`,
      stationId,
      dispenserNumber: data.dispenserNumber.trim().toUpperCase(),
      name: data.name.trim(),
      makeModel: data.makeModel?.trim() || undefined,
      operatingStatus: data.operatingStatus || "Open",
      status: data.status || "Active",
      nozzles: [],
      nozzleCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.dispensers.push(newDispenser);
    return JSON.parse(JSON.stringify(newDispenser));
  }

  async updateDispenser(
    stationId: string,
    dispenserId: string,
    data: DispenserFormData
  ): Promise<FuelDispenser> {
    await this.delay(200);

    const index = this.dispensers.findIndex((d) => d.stationId === stationId && d.id === dispenserId);
    if (index === -1) {
      throw new Error(`Dispenser with ID "${dispenserId}" not found at station "${stationId}".`);
    }

    const conflict = this.dispensers.find(
      (d) =>
        d.stationId === stationId &&
        d.id !== dispenserId &&
        d.dispenserNumber.trim().toLowerCase() === data.dispenserNumber.trim().toLowerCase()
    );
    if (conflict) {
      throw new Error(`Dispenser identifier "${data.dispenserNumber}" is already used by another dispenser.`);
    }

    const current = this.dispensers[index];
    const updated: FuelDispenser = {
      ...current,
      dispenserNumber: data.dispenserNumber.trim().toUpperCase(),
      name: data.name.trim(),
      makeModel: data.makeModel?.trim() || undefined,
      operatingStatus: data.operatingStatus || current.operatingStatus,
      status: data.status || current.status,
      updatedAt: new Date().toISOString(),
    };

    this.dispensers[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async updateDispenserStatus(
    stationId: string,
    dispenserId: string,
    status: BunkOSStatus
  ): Promise<FuelDispenser> {
    await this.delay(150);

    const index = this.dispensers.findIndex((d) => d.stationId === stationId && d.id === dispenserId);
    if (index === -1) {
      throw new Error(`Dispenser with ID "${dispenserId}" not found.`);
    }

    const current = this.dispensers[index];
    const updated: FuelDispenser = {
      ...current,
      status,
      operatingStatus: status === "Inactive" ? "Closed" : "Open",
      updatedAt: new Date().toISOString(),
    };

    this.dispensers[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async addNozzle(stationId: string, dispenserId: string, data: NozzleFormData): Promise<FuelNozzle> {
    await this.delay(200);

    const dispenser = this.dispensers.find((d) => d.stationId === stationId && d.id === dispenserId);
    if (!dispenser) {
      throw new Error(`Dispenser with ID "${dispenserId}" not found.`);
    }

    const duplicate = dispenser.nozzles.find(
      (nz) => nz.nozzleNumber.trim().toLowerCase() === data.nozzleNumber.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Nozzle "${data.nozzleNumber}" already exists on Dispenser ${dispenser.dispenserNumber}.`);
    }

    const fuelType = this.fuelTypes.find((ft) => ft.id === data.fuelTypeId);
    if (!fuelType) {
      throw new Error(`Fuel type with ID "${data.fuelTypeId}" not found.`);
    }

    const now = new Date().toISOString();
    const newNozzle: FuelNozzle = {
      id: `nz-${dispenserId.replace("dsp-", "")}-${String(dispenser.nozzles.length + 1).padStart(2, "0")}`,
      stationId,
      dispenserId,
      nozzleNumber: data.nozzleNumber.trim().toUpperCase(),
      fuelType,
      status: data.status || "Active",
      createdAt: now,
      updatedAt: now,
    };

    dispenser.nozzles.push(newNozzle);
    dispenser.nozzleCount = dispenser.nozzles.length;
    dispenser.updatedAt = now;

    return JSON.parse(JSON.stringify(newNozzle));
  }

  async updateNozzle(
    stationId: string,
    dispenserId: string,
    nozzleId: string,
    data: NozzleFormData
  ): Promise<FuelNozzle> {
    await this.delay(200);

    const dispenser = this.dispensers.find((d) => d.stationId === stationId && d.id === dispenserId);
    if (!dispenser) {
      throw new Error(`Dispenser with ID "${dispenserId}" not found.`);
    }

    const nzIndex = dispenser.nozzles.findIndex((nz) => nz.id === nozzleId);
    if (nzIndex === -1) {
      throw new Error(`Nozzle with ID "${nozzleId}" not found on this dispenser.`);
    }

    const duplicate = dispenser.nozzles.find(
      (nz) =>
        nz.id !== nozzleId &&
        nz.nozzleNumber.trim().toLowerCase() === data.nozzleNumber.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Nozzle "${data.nozzleNumber}" already exists on Dispenser ${dispenser.dispenserNumber}.`);
    }

    const fuelType = this.fuelTypes.find((ft) => ft.id === data.fuelTypeId);
    if (!fuelType) {
      throw new Error(`Fuel type with ID "${data.fuelTypeId}" not found.`);
    }

    const current = dispenser.nozzles[nzIndex];
    const now = new Date().toISOString();
    const updated: FuelNozzle = {
      ...current,
      nozzleNumber: data.nozzleNumber.trim().toUpperCase(),
      fuelType,
      status: data.status || current.status,
      updatedAt: now,
    };

    dispenser.nozzles[nzIndex] = updated;
    dispenser.updatedAt = now;

    return JSON.parse(JSON.stringify(updated));
  }

  async updateNozzleStatus(
    stationId: string,
    dispenserId: string,
    nozzleId: string,
    status: BunkOSStatus
  ): Promise<FuelNozzle> {
    await this.delay(150);

    const dispenser = this.dispensers.find((d) => d.stationId === stationId && d.id === dispenserId);
    if (!dispenser) {
      throw new Error(`Dispenser not found.`);
    }

    const nzIndex = dispenser.nozzles.findIndex((nz) => nz.id === nozzleId);
    if (nzIndex === -1) {
      throw new Error(`Nozzle not found.`);
    }

    const current = dispenser.nozzles[nzIndex];
    const now = new Date().toISOString();
    const updated: FuelNozzle = {
      ...current,
      status,
      updatedAt: now,
    };

    dispenser.nozzles[nzIndex] = updated;
    dispenser.updatedAt = now;

    return JSON.parse(JSON.stringify(updated));
  }

  async getDispenserSummary(stationId: string): Promise<DispenserSummaryMetrics> {
    await this.delay(50);
    const stationDispensers = this.dispensers.filter((d) => d.stationId === stationId);
    const totalDispensers = stationDispensers.length;
    const activeDispensers = stationDispensers.filter((d) => d.status === "Active").length;
    const inactiveDispensers = stationDispensers.filter((d) => d.status === "Inactive").length;

    let totalNozzles = 0;
    let activeNozzles = 0;
    let inactiveNozzles = 0;

    for (const d of stationDispensers) {
      totalNozzles += d.nozzles.length;
      activeNozzles += d.nozzles.filter((nz) => nz.status === "Active").length;
      inactiveNozzles += d.nozzles.filter((nz) => nz.status === "Inactive").length;
    }

    return {
      totalDispensers,
      activeDispensers,
      inactiveDispensers,
      totalNozzles,
      activeNozzles,
      inactiveNozzles,
    };
  }

  async getAvailableFuelTypes(): Promise<FuelTypeRef[]> {
    await this.delay(50);
    return [...this.fuelTypes];
  }
}

export const dispenserService: IDispenserService = new MockDispenserService();
