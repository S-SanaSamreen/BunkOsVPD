import {
  MeterReading,
  MeterReadingType,
  ShiftMeterReadingsFormData,
  MeterReadingFilter,
  MeterReadingSummaryMetrics,
} from "@/types/meter-reading";
import { mockMeterReadings } from "@/mocks/meter-readings/meterReadingMockData";

/**
 * Service contract for Nozzle-Level Meter Reading operations.
 * Strictly decoupled from direct backend / FastAPI dependencies.
 */
export interface IMeterReadingService {
  getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]>;
  getReadingById(id: string): Promise<MeterReading | null>;
  getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]>;
  saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]>;
  submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]>;
  beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]>;
  verifyShiftReadings(
    shiftId: string,
    readingType: MeterReadingType,
    verifiedBy: string,
    notes?: string
  ): Promise<MeterReading[]>;
  returnShiftReadings(
    shiftId: string,
    readingType: MeterReadingType,
    reason: string
  ): Promise<MeterReading[]>;
  getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics>;
}

/**
 * In-memory Mock implementation of IMeterReadingService.
 */
export class MockMeterReadingService implements IMeterReadingService {
  private readings: MeterReading[] = JSON.parse(JSON.stringify(mockMeterReadings));

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]> {
    await this.delay();
    let result = [...this.readings];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((r) => r.stationId === filter.stationId);
    }

    if (filter?.shiftId && filter.shiftId !== "ALL") {
      result = result.filter((r) => r.shiftId === filter.shiftId);
    }

    if (filter?.readingType && filter.readingType !== "ALL") {
      result = result.filter((r) => r.readingType === filter.readingType);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((r) => r.status === filter.status);
    }

    if (filter?.dispenserId && filter.dispenserId !== "ALL") {
      result = result.filter((r) => r.dispenserId === filter.dispenserId);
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
          r.notes?.toLowerCase().includes(q) ||
          r.returnReason?.toLowerCase().includes(q)
      );
    }

    // Default sorting by recordedAt descending
    result.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

    return JSON.parse(JSON.stringify(result));
  }

  async getReadingById(id: string): Promise<MeterReading | null> {
    await this.delay(100);
    const item = this.readings.find((r) => r.id === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]> {
    await this.delay(100);
    let result = this.readings.filter((r) => r.shiftId === shiftId);
    if (readingType) {
      result = result.filter((r) => r.readingType === readingType);
    }
    return JSON.parse(JSON.stringify(result));
  }

  async saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]> {
    await this.delay(200);

    if (!data.stationId || !data.shiftId || !data.readingType) {
      throw new Error("Station, shift, and reading type are required.");
    }
    if (!data.entries || data.entries.length === 0) {
      throw new Error("No nozzle reading values were provided.");
    }

    // Validation: no negative values
    for (const entry of data.entries) {
      if (typeof entry.readingValue !== "number" || isNaN(entry.readingValue) || entry.readingValue < 0) {
        throw new Error("Meter readings must be valid positive numbers.");
      }
    }

    const now = new Date().toISOString();
    const updatedOrCreated: MeterReading[] = [];

    for (const entry of data.entries) {
      const existingIndex = this.readings.findIndex(
        (r) =>
          r.shiftId === data.shiftId &&
          r.nozzleId === entry.nozzleId &&
          r.readingType === data.readingType
      );

      if (existingIndex !== -1) {
        const current = this.readings[existingIndex];
        if (current.status === "Verified") {
          throw new Error("Cannot edit a verified meter reading.");
        }
        const updated: MeterReading = {
          ...current,
          readingValue: entry.readingValue,
          status: data.status,
          recordedBy: data.recordedBy,
          recordedAt: now,
          notes: entry.notes || current.notes,
          returnReason: data.status === "Submitted" ? undefined : current.returnReason,
          updatedAt: now,
        };
        this.readings[existingIndex] = updated;
        updatedOrCreated.push(updated);
      } else {
        const newReading: MeterReading = {
          id: `mr-${String(Date.now()).slice(-5)}-${entry.nozzleId}`,
          stationId: data.stationId,
          shiftId: data.shiftId,
          dispenserId: entry.dispenserId,
          nozzleId: entry.nozzleId,
          readingType: data.readingType,
          readingValue: entry.readingValue,
          recordedAt: now,
          recordedBy: data.recordedBy,
          status: data.status,
          notes: entry.notes,
          createdAt: now,
          updatedAt: now,
        };
        this.readings.unshift(newReading);
        updatedOrCreated.push(newReading);
      }
    }

    return JSON.parse(JSON.stringify(updatedOrCreated));
  }

  async submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    await this.delay(150);
    const matches = this.readings.filter(
      (r) => r.shiftId === shiftId && r.readingType === readingType
    );

    if (matches.length === 0) {
      throw new Error(`No ${readingType.toLowerCase()} readings recorded for this shift.`);
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      r.status = "Submitted";
      r.returnReason = undefined;
      r.updatedAt = now;
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    await this.delay(150);
    const matches = this.readings.filter(
      (r) => r.shiftId === shiftId && r.readingType === readingType
    );

    if (matches.length === 0) {
      throw new Error(`No readings found for shift.`);
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      if (r.status === "Submitted") {
        r.status = "Under Verification";
        r.updatedAt = now;
      }
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async verifyShiftReadings(
    shiftId: string,
    readingType: MeterReadingType,
    verifiedBy: string,
    notes?: string
  ): Promise<MeterReading[]> {
    await this.delay(150);
    const matches = this.readings.filter(
      (r) => r.shiftId === shiftId && r.readingType === readingType
    );

    if (matches.length === 0) {
      throw new Error(`No readings found for shift.`);
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      r.status = "Verified";
      r.verifiedBy = verifiedBy;
      r.verifiedAt = now;
      r.updatedAt = now;
      if (notes) {
        r.notes = r.notes ? `${r.notes} | Verified: ${notes}` : `Verified: ${notes}`;
      }
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async returnShiftReadings(
    shiftId: string,
    readingType: MeterReadingType,
    reason: string
  ): Promise<MeterReading[]> {
    await this.delay(150);

    if (!reason || !reason.trim()) {
      throw new Error("A reason is required when returning meter readings for revision.");
    }

    const matches = this.readings.filter(
      (r) => r.shiftId === shiftId && r.readingType === readingType
    );

    if (matches.length === 0) {
      throw new Error(`No readings found for shift.`);
    }

    const now = new Date().toISOString();
    matches.forEach((r) => {
      r.status = "Returned";
      r.returnReason = reason.trim();
      r.updatedAt = now;
    });

    return JSON.parse(JSON.stringify(matches));
  }

  async getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics> {
    await this.delay(50);
    let list = [...this.readings];

    if (filter?.stationId && filter.stationId !== "ALL") {
      list = list.filter((r) => r.stationId === filter.stationId);
    }

    const totalReadings = list.length;
    const pendingVerification = list.filter(
      (r) => r.status === "Submitted" || r.status === "Under Verification"
    ).length;
    const verified = list.filter((r) => r.status === "Verified").length;
    const returned = list.filter((r) => r.status === "Returned").length;
    const openingReadings = list.filter((r) => r.readingType === "OPENING").length;
    const closingReadings = list.filter((r) => r.readingType === "CLOSING").length;

    return {
      totalReadings,
      pendingVerification,
      verified,
      returned,
      openingReadings,
      closingReadings,
    };
  }
}

export const meterReadingService: IMeterReadingService = new MockMeterReadingService();
