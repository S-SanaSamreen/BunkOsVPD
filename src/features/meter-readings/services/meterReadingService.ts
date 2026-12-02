import { MeterReading, MeterReadingType, ShiftMeterReadingsFormData, MeterReadingFilter, MeterReadingSummaryMetrics } from "@/types/meter-reading";
import { supabase } from "@/lib/supabase";
import { mockMeterReadings } from "@/mocks/meter-readings/meterReadingMockData";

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
    stationId: row.station_id as string,
    shiftId: row.shift_id as string,
    dispenserId: row.dispenser_id as string,
    nozzleId: row.nozzle_id as string,
    readingType: row.reading_type as MeterReadingType,
    readingValue: Number(row.reading_value),
    recordedAt: row.recorded_at as string,
    recordedBy: row.recorded_by as string,
    status: row.status as MeterReading["status"],
    verifiedBy: row.verified_by as string | undefined,
    verifiedAt: row.verified_at as string | undefined,
    notes: row.notes as string | undefined,
    returnReason: row.return_reason as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

let seeded = false;
async function ensureSeeded() {
  if (seeded) return;
  const { count } = await supabase.from("meter_readings").select("*", { count: "exact", head: true });
  if ((count ?? 0) === 0) {
    const rows = mockMeterReadings.map((r) => ({
      id: r.id, station_id: r.stationId, shift_id: r.shiftId,
      dispenser_id: r.dispenserId, nozzle_id: r.nozzleId,
      reading_type: r.readingType, reading_value: r.readingValue,
      recorded_at: r.recordedAt, recorded_by: r.recordedBy, status: r.status,
      verified_by: r.verifiedBy ?? null, verified_at: r.verifiedAt ?? null,
      notes: r.notes ?? null, return_reason: r.returnReason ?? null,
      created_at: r.createdAt, updated_at: r.updatedAt,
    }));
    await supabase.from("meter_readings").insert(rows);
  }
  seeded = true;
}

class SupabaseMeterReadingService implements IMeterReadingService {
  async getReadings(filter?: MeterReadingFilter): Promise<MeterReading[]> {
    await ensureSeeded();
    let query = supabase.from("meter_readings").select("*");
    if (filter?.stationId && filter.stationId !== "ALL") query = query.eq("station_id", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") query = query.eq("shift_id", filter.shiftId);
    if (filter?.readingType && filter.readingType !== "ALL") query = query.eq("reading_type", filter.readingType);
    if (filter?.status && filter.status !== "ALL") query = query.eq("status", filter.status);
    if (filter?.dispenserId && filter.dispenserId !== "ALL") query = query.eq("dispenser_id", filter.dispenserId);
    const { data, error } = await query.order("recorded_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(toReading);
  }

  async getReadingById(id: string): Promise<MeterReading | null> {
    const { data } = await supabase.from("meter_readings").select("*").eq("id", id).single();
    return data ? toReading(data) : null;
  }

  async getShiftReadings(shiftId: string, readingType?: MeterReadingType): Promise<MeterReading[]> {
    let query = supabase.from("meter_readings").select("*").eq("shift_id", shiftId);
    if (readingType) query = query.eq("reading_type", readingType);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map(toReading);
  }

  async saveShiftReadings(data: ShiftMeterReadingsFormData): Promise<MeterReading[]> {
    const now = new Date().toISOString();
    const results: MeterReading[] = [];

    for (const entry of data.entries) {
      const { data: existing } = await supabase.from("meter_readings").select("*")
        .eq("shift_id", data.shiftId).eq("nozzle_id", entry.nozzleId).eq("reading_type", data.readingType).single();

      if (existing) {
        const { data: updated, error } = await supabase.from("meter_readings")
          .update({ reading_value: entry.readingValue, status: data.status, recorded_by: data.recordedBy, recorded_at: now, notes: entry.notes ?? existing.notes, return_reason: data.status === "Submitted" ? null : existing.return_reason, updated_at: now })
          .eq("id", existing.id).select().single();
        if (error) throw new Error(error.message);
        results.push(toReading(updated));
      } else {
        const newRow = {
          id: `mr-${Date.now()}-${entry.nozzleId}`,
          station_id: data.stationId, shift_id: data.shiftId,
          dispenser_id: entry.dispenserId, nozzle_id: entry.nozzleId,
          reading_type: data.readingType, reading_value: entry.readingValue,
          recorded_at: now, recorded_by: data.recordedBy, status: data.status,
          notes: entry.notes ?? null, created_at: now, updated_at: now,
        };
        const { data: inserted, error } = await supabase.from("meter_readings").insert(newRow).select().single();
        if (error) throw new Error(error.message);
        results.push(toReading(inserted));
      }
    }
    return results;
  }

  async submitShiftReadings(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("meter_readings")
      .update({ status: "Submitted", return_reason: null, updated_at: now })
      .eq("shift_id", shiftId).eq("reading_type", readingType).select();
    if (error) throw new Error(error.message);
    return (data || []).map(toReading);
  }

  async beginVerification(shiftId: string, readingType: MeterReadingType): Promise<MeterReading[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("meter_readings")
      .update({ status: "Under Verification", updated_at: now })
      .eq("shift_id", shiftId).eq("reading_type", readingType).eq("status", "Submitted").select();
    if (error) throw new Error(error.message);
    return (data || []).map(toReading);
  }

  async verifyShiftReadings(shiftId: string, readingType: MeterReadingType, verifiedBy: string, notes?: string): Promise<MeterReading[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("meter_readings")
      .update({ status: "Verified", verified_by: verifiedBy, verified_at: now, updated_at: now, ...(notes && { notes }) })
      .eq("shift_id", shiftId).eq("reading_type", readingType).select();
    if (error) throw new Error(error.message);
    return (data || []).map(toReading);
  }

  async returnShiftReadings(shiftId: string, readingType: MeterReadingType, reason: string): Promise<MeterReading[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("meter_readings")
      .update({ status: "Returned", return_reason: reason, updated_at: now })
      .eq("shift_id", shiftId).eq("reading_type", readingType).select();
    if (error) throw new Error(error.message);
    return (data || []).map(toReading);
  }

  async getSummary(filter?: MeterReadingFilter): Promise<MeterReadingSummaryMetrics> {
    let query = supabase.from("meter_readings").select("status, reading_type");
    if (filter?.stationId && filter.stationId !== "ALL") query = query.eq("station_id", filter.stationId);
    const { data } = await query;
    const list = data || [];
    return {
      totalReadings: list.length,
      pendingVerification: list.filter((r) => r.status === "Submitted" || r.status === "Under Verification").length,
      verified: list.filter((r) => r.status === "Verified").length,
      returned: list.filter((r) => r.status === "Returned").length,
      openingReadings: list.filter((r) => r.reading_type === "OPENING").length,
      closingReadings: list.filter((r) => r.reading_type === "CLOSING").length,
    };
  }
}

export const meterReadingService: IMeterReadingService = new SupabaseMeterReadingService();
