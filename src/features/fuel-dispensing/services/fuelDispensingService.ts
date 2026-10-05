import {
  FuelDispensingRecord,
  FuelDispensingFormData,
  FuelDispensingFilter,
  FuelDispensingSummaryMetrics,
} from "@/types/fuel-dispensing";
import { mockFuelDispensingRecords } from "@/mocks/fuel-dispensing/fuelDispensingMockData";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

/**
 * Service contract for Fuel Dispensing Operations.
 * Completely decoupled from FastAPI and direct backend network transport.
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

/**
 * In-memory Mock implementation of IFuelDispensingService.
 */
export class MockFuelDispensingService implements IFuelDispensingService {
  private records: FuelDispensingRecord[] = JSON.parse(
    JSON.stringify(mockFuelDispensingRecords)
  );

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getRecords(filter?: FuelDispensingFilter): Promise<FuelDispensingRecord[]> {
    await this.delay();
    let result = [...this.records];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((r) => r.stationId === filter.stationId);
    }

    if (filter?.shiftId && filter.shiftId !== "ALL") {
      result = result.filter((r) => r.shiftId === filter.shiftId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((r) => r.status === filter.status);
    }

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((r) => r.fuelType.id === filter.fuelTypeId);
    }

    if (filter?.dispenserId && filter.dispenserId !== "ALL") {
      result = result.filter((r) => r.dispenserId === filter.dispenserId);
    }

    if (filter?.nozzleId && filter.nozzleId !== "ALL") {
      result = result.filter((r) => r.nozzleId === filter.nozzleId);
    }

    if (filter?.attendantId && filter.attendantId !== "ALL") {
      result = result.filter((r) => r.recordedBy === filter.attendantId);
    }

    if (filter?.date && filter.date.trim()) {
      result = result.filter((r) => r.recordedAt.startsWith(filter.date!));
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.shiftId.toLowerCase().includes(q) ||
          r.nozzleId.toLowerCase().includes(q) ||
          r.dispenserId.toLowerCase().includes(q) ||
          r.fuelType.name.toLowerCase().includes(q) ||
          r.fuelType.code.toLowerCase().includes(q) ||
          r.notes?.toLowerCase().includes(q) ||
          r.reviewNotes?.toLowerCase().includes(q)
      );
    }

    // Default sort by recordedAt descending
    result.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

    return JSON.parse(JSON.stringify(result));
  }

  async getRecordById(id: string): Promise<FuelDispensingRecord | null> {
    await this.delay(100);
    const item = this.records.find((r) => r.id === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async getShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]> {
    await this.delay(100);
    const items = this.records.filter((r) => r.shiftId === shiftId);
    return JSON.parse(JSON.stringify(items));
  }

  async createOrUpdateRecord(
    data: FuelDispensingFormData,
    recordedBy: string
  ): Promise<FuelDispensingRecord> {
    await this.delay(200);

    if (!data.stationId || !data.shiftId || !data.dispenserId || !data.nozzleId) {
      throw new Error("Station, shift, dispenser, and nozzle selections are required.");
    }

    const fuelTypeObj =
      MOCK_FUEL_TYPES.find((ft) => ft.id === data.fuelTypeId) ||
      MOCK_FUEL_TYPES[0];

    const opening = typeof data.openingReadingValue === "number" ? data.openingReadingValue : undefined;
    const closing = typeof data.closingReadingValue === "number" ? data.closingReadingValue : undefined;
    
    // Informational preview calculation
    let qty = data.dispensedQuantity;
    if (qty === undefined && opening !== undefined && closing !== undefined) {
      qty = Math.max(0, closing - opening);
    }

    const rate = data.ratePerUnit;
    const gross = qty !== undefined && rate !== undefined ? qty * rate : undefined;

    const now = new Date().toISOString();

    const existingIndex = this.records.findIndex(
      (r) =>
        r.shiftId === data.shiftId &&
        r.nozzleId === data.nozzleId &&
        r.dispenserId === data.dispenserId
    );

    if (existingIndex !== -1) {
      const current = this.records[existingIndex];
      if (current.status === "Reviewed") {
        throw new Error("Cannot edit a reviewed fuel dispensing record.");
      }

      const updated: FuelDispensingRecord = {
        ...current,
        fuelType: fuelTypeObj,
        openingReadingValue: opening,
        closingReadingValue: closing,
        dispensedQuantity: qty,
        unit: data.unit || "Litres",
        ratePerUnit: rate,
        grossAmount: gross,
        recordedBy: recordedBy || current.recordedBy,
        recordedAt: now,
        status: data.status || current.status,
        notes: data.notes || current.notes,
        updatedAt: now,
      };

      this.records[existingIndex] = updated;
      return JSON.parse(JSON.stringify(updated));
    } else {
      const newRecord: FuelDispensingRecord = {
        id: `fdr-${String(Date.now()).slice(-5)}-${data.nozzleId}`,
        stationId: data.stationId,
        shiftId: data.shiftId,
        dispenserId: data.dispenserId,
        nozzleId: data.nozzleId,
        fuelType: fuelTypeObj,
        openingReadingValue: opening,
        closingReadingValue: closing,
        dispensedQuantity: qty,
        unit: data.unit || "Litres",
        ratePerUnit: rate,
        grossAmount: gross,
        recordedBy,
        recordedAt: now,
        status: data.status || "Draft",
        notes: data.notes,
        createdAt: now,
        updatedAt: now,
      };

      this.records.unshift(newRecord);
      return JSON.parse(JSON.stringify(newRecord));
    }
  }

  async submitShiftRecords(shiftId: string): Promise<FuelDispensingRecord[]> {
    await this.delay(150);
    const matches = this.records.filter((r) => r.shiftId === shiftId);

    if (matches.length === 0) {
      throw new Error("No fuel dispensing records found for this shift.");
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      if (r.status === "Draft") {
        r.status = "Submitted";
        r.updatedAt = now;
      }
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async beginReview(shiftId: string): Promise<FuelDispensingRecord[]> {
    await this.delay(150);
    const matches = this.records.filter((r) => r.shiftId === shiftId);

    if (matches.length === 0) {
      throw new Error("No records found for shift.");
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      if (r.status === "Submitted") {
        r.status = "Under Review";
        r.updatedAt = now;
      }
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async reviewShiftRecords(
    shiftId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<FuelDispensingRecord[]> {
    await this.delay(150);
    const matches = this.records.filter((r) => r.shiftId === shiftId);

    if (matches.length === 0) {
      throw new Error("No records found for shift.");
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      r.status = "Reviewed";
      r.reviewedBy = reviewedBy;
      r.reviewedAt = now;
      r.updatedAt = now;
      if (reviewNotes) {
        r.reviewNotes = reviewNotes;
      }
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async getSummary(filter?: FuelDispensingFilter): Promise<FuelDispensingSummaryMetrics> {
    await this.delay(50);
    let list = [...this.records];

    if (filter?.stationId && filter.stationId !== "ALL") {
      list = list.filter((r) => r.stationId === filter.stationId);
    }

    const totalRecords = list.length;
    const submitted = list.filter((r) => r.status === "Submitted").length;
    const underReview = list.filter((r) => r.status === "Under Review").length;
    const reviewed = list.filter((r) => r.status === "Reviewed").length;
    const draft = list.filter((r) => r.status === "Draft").length;

    const totalDispensedVolume = list.reduce((sum, r) => {
      return sum + (r.dispensedQuantity || 0);
    }, 0);

    return {
      totalRecords,
      submitted,
      underReview,
      reviewed,
      draft,
      totalDispensedVolume,
    };
  }
}

export const fuelDispensingService: IFuelDispensingService = new MockFuelDispensingService();
