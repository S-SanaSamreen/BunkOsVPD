import { MeterReading, MeterReadingType, ShiftMeterReadingsFormData, MeterReadingFilter, MeterReadingSummaryMetrics } from "@/types/meter-reading";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export interface IMeterReadingService {
  getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]>;
  getReadingById(id: string): Promise<MeterReading | null>;
  getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]>;
  saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]>;
  submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]>;
  beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]>;
  verifyShiftReadings(shiftId: string, readingType: MeterReadingType, verifiedBy: string, notes?: string): Promise<MeterReading[]>;
  returnShiftReadings(shiftId: string, readingType: MeterReadingType, reason: string): Promise<MeterReading[]>;
  getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics>;
}

function toReading(row: Record<string, unknown>): MeterReading {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    shiftId: (row.shift_id ?? row.shiftId) as string,
    dispenserId: (row.dispenser_id ?? row.dispenserId) as string,
    nozzleId: (row.nozzle_id ?? row.nozzleId) as string,
    readingType: (row.reading_type ?? row.readingType) as MeterReadingType,
    readingValue: Number(row.reading_value ?? row.readingValue),
    recordedAt: (row.recorded_at ?? row.recordedAt) as string,
    recordedBy: (row.recorded_by ?? row.recordedBy) as string,
    status: row.status as MeterReading["status"],
    verifiedBy: (row.verified_by ?? row.verifiedBy) as string | undefined,
    verifiedAt: (row.verified_at ?? row.verifiedAt) as string | undefined,
    notes: row.notes as string | undefined,
    returnReason: (row.return_reason ?? row.returnReason) as string | undefined,
    createdAt: (row.created_at ?? row.createdAt) as string,
    updatedAt: (row.updated_at ?? row.updatedAt) as string,
  };
}

async function api(path: string, options?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

class FastAPIMeterReadingService implements IMeterReadingService {
  async getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") params.set("shiftId", filter.shiftId);
    if (filter?.readingType && filter.readingType !== "ALL") params.set("readingType", filter.readingType);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.dispenserId && filter.dispenserId !== "ALL") params.set("dispenserId", filter.dispenserId);
    const data = await api(`/meter-readings?${params}`);
    return data.map(toReading);
  }

  async getReadingById(id: string): Promise<MeterReading | null> {
    try {
      return toReading(await api(`/meter-readings/${id}`));
    } catch { return null; }
  }

  async getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]> {
    const params = readingType ? `?readingType=${readingType}` : "";
    const data = await api(`/meter-readings/shift/${shiftId}${params}`);
    return data.map(toReading);
  }

  async saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]> {
    const rows = await api("/meter-readings/save", { method: "POST", body: JSON.stringify(data) });
    return rows.map(toReading);
  }

  async submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    const rows = await api(`/meter-readings/shift/${shiftId}/submit`, { method: "PATCH", body: JSON.stringify({ readingType }) });
    return rows.map(toReading);
  }

  async beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    const rows = await api(`/meter-readings/shift/${shiftId}/begin-verification`, { method: "PATCH", body: JSON.stringify({ readingType }) });
    return rows.map(toReading);
  }

  async verifyShiftReadings(shiftId: string, readingType: MeterReadingType, verifiedBy: string, notes?: string): Promise<MeterReading[]> {
    const rows = await api(`/meter-readings/shift/${shiftId}/verify`, { method: "PATCH", body: JSON.stringify({ readingType, verifiedBy, notes }) });
    return rows.map(toReading);
  }

  async returnShiftReadings(shiftId: string, readingType: MeterReadingType, reason: string): Promise<MeterReading[]> {
    const rows = await api(`/meter-readings/shift/${shiftId}/return`, { method: "PATCH", body: JSON.stringify({ readingType, reason }) });
    return rows.map(toReading);
  }

  async getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    return api(`/meter-readings/summary?${params}`);
  }
}

export const meterReadingService: IMeterReadingService = new FastAPIMeterReadingService();
