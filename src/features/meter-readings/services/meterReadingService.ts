import {
  MeterReading,
  MeterReadingType,
  ShiftMeterReadingsFormData,
  MeterReadingFilter,
  MeterReadingSummaryMetrics,
} from "@/types/meter-reading";
import { apiClient, buildQueryString } from "@/lib/api/client";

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

export class FastAPIMeterReadingService implements IMeterReadingService {
  async getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]> {
    let rows = await apiClient.get<MeterReading[]>(
      `/meter-readings${buildQueryString({
        stationId: filter?.stationId,
        shiftId: filter?.shiftId,
        readingType: filter?.readingType,
        status: filter?.status,
        dispenserId: filter?.dispenserId,
      })}`
    );
    if (filter?.date) {
      rows = rows.filter((r) => r.recordedAt.startsWith(filter.date!));
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      rows = rows.filter(
        (r) =>
          r.shiftId.toLowerCase().includes(q) ||
          r.dispenserId.toLowerCase().includes(q) ||
          r.nozzleId.toLowerCase().includes(q) ||
          (r.notes && r.notes.toLowerCase().includes(q))
      );
    }
    return rows;
  }

  async getReadingById(id: string): Promise<MeterReading | null> {
    try {
      return await apiClient.get<MeterReading>(`/meter-readings/${id}`);
    } catch {
      return null;
    }
  }

  async getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]> {
    return this.getReadings({ shiftId, readingType });
  }

  async saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]> {
    return apiClient.put<MeterReading[]>("/meter-readings/batch", data);
  }

  async submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    return apiClient.post<MeterReading[]>(`/meter-readings/shifts/${shiftId}/submit`, {
      readingType,
    });
  }

  async beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    return apiClient.post<MeterReading[]>(
      `/meter-readings/shifts/${shiftId}/begin-verification`,
      { readingType }
    );
  }

  async verifyShiftReadings(
    shiftId: string,
    readingType: MeterReadingType,
    _verifiedBy: string,
    notes?: string
  ): Promise<MeterReading[]> {
    return apiClient.post<MeterReading[]>(`/meter-readings/shifts/${shiftId}/verify`, {
      readingType,
      notes,
    });
  }

  async returnShiftReadings(
    shiftId: string,
    readingType: MeterReadingType,
    reason: string
  ): Promise<MeterReading[]> {
    return apiClient.post<MeterReading[]>(`/meter-readings/shifts/${shiftId}/return`, {
      readingType,
      reason,
    });
  }

  async getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics> {
    return apiClient.get<MeterReadingSummaryMetrics>(
      `/meter-readings/summary${buildQueryString({ stationId: filter?.stationId })}`
    );
  }
}

export const meterReadingService: IMeterReadingService = new FastAPIMeterReadingService();
