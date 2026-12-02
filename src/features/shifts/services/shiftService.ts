import { Shift, ShiftFormData, ShiftFilter, ShiftSummaryMetrics } from "@/types/shift";
import { supabase } from "@/lib/supabase";
import { mockShifts } from "@/mocks/shifts/shiftMockData";

export interface IShiftService {
  getShifts(filter?: ShiftFilter): Promise<Shift[]>;
  getShiftById(shiftId: string): Promise<Shift | null>;
  createShift(data: ShiftFormData): Promise<Shift>;
  updateShift(shiftId: string, data: ShiftFormData): Promise<Shift>;
  startShift(shiftId: string): Promise<Shift>;
  submitShift(shiftId: string, notes?: string): Promise<Shift>;
  beginVerification(shiftId: string): Promise<Shift>;
  verifyShift(shiftId: string, notes?: string): Promise<Shift>;
  returnShiftForRevision(shiftId: string, notes: string): Promise<Shift>;
  closeShift(shiftId: string): Promise<Shift>;
  cancelShift(shiftId: string, reason?: string): Promise<Shift>;
  getShiftSummary(filter?: { stationId?: string; managerId?: string; attendantId?: string }): Promise<ShiftSummaryMetrics>;
}

// Map DB row → Shift
function toShift(row: Record<string, unknown>): Shift {
  return {
    id: row.id as string,
    stationId: row.station_id as string,
    shiftCode: row.shift_code as string,
    name: row.name as string,
    shiftDate: row.shift_date as string,
    startTime: row.start_time as string,
    endTime: row.end_time as string,
    status: row.status as Shift["status"],
    managerId: row.manager_id as string,
    attendantIds: (row.attendant_ids as string[]) || [],
    notes: row.notes as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    startedAt: row.started_at as string | undefined,
    submittedAt: row.submitted_at as string | undefined,
    verifiedAt: row.verified_at as string | undefined,
    closedAt: row.closed_at as string | undefined,
    cancelledAt: row.cancelled_at as string | undefined,
  };
}

// Map Shift → DB row
function toRow(shift: Partial<Shift>) {
  return {
    ...(shift.id && { id: shift.id }),
    ...(shift.stationId && { station_id: shift.stationId }),
    ...(shift.shiftCode && { shift_code: shift.shiftCode }),
    ...(shift.name && { name: shift.name }),
    ...(shift.shiftDate && { shift_date: shift.shiftDate }),
    ...(shift.startTime && { start_time: shift.startTime }),
    ...(shift.endTime && { end_time: shift.endTime }),
    ...(shift.status && { status: shift.status }),
    ...(shift.managerId && { manager_id: shift.managerId }),
    ...(shift.attendantIds && { attendant_ids: shift.attendantIds }),
    notes: shift.notes ?? null,
    updated_at: new Date().toISOString(),
    ...(shift.startedAt !== undefined && { started_at: shift.startedAt }),
    ...(shift.submittedAt !== undefined && { submitted_at: shift.submittedAt }),
    ...(shift.verifiedAt !== undefined && { verified_at: shift.verifiedAt }),
    ...(shift.closedAt !== undefined && { closed_at: shift.closedAt }),
    ...(shift.cancelledAt !== undefined && { cancelled_at: shift.cancelledAt }),
  };
}

let seeded = false;
async function ensureSeeded() {
  if (seeded) return;
  const { count } = await supabase.from("shifts").select("*", { count: "exact", head: true });
  if ((count ?? 0) === 0) {
    const rows = mockShifts.map((s) => ({
      id: s.id,
      station_id: s.stationId,
      shift_code: s.shiftCode,
      name: s.name,
      shift_date: s.shiftDate,
      start_time: s.startTime,
      end_time: s.endTime,
      status: s.status,
      manager_id: s.managerId,
      attendant_ids: s.attendantIds,
      notes: s.notes ?? null,
      created_at: s.createdAt,
      updated_at: s.updatedAt,
      started_at: s.startedAt ?? null,
      submitted_at: s.submittedAt ?? null,
      verified_at: s.verifiedAt ?? null,
      closed_at: s.closedAt ?? null,
      cancelled_at: s.cancelledAt ?? null,
    }));
    await supabase.from("shifts").insert(rows);
  }
  seeded = true;
}

class SupabaseShiftService implements IShiftService {
  async getShifts(filter?: ShiftFilter): Promise<Shift[]> {
    await ensureSeeded();
    let query = supabase.from("shifts").select("*");
    if (filter?.stationId && filter.stationId !== "ALL") query = query.eq("station_id", filter.stationId);
    if (filter?.status && filter.status !== "ALL") query = query.eq("status", filter.status);
    if (filter?.date) query = query.eq("shift_date", filter.date);
    if (filter?.managerId) query = query.eq("manager_id", filter.managerId);
    const { data, error } = await query.order("shift_date", { ascending: false });
    if (error) throw new Error(error.message);
    let shifts = (data || []).map(toShift);
    if (filter?.attendantId) {
      const id = filter.attendantId;
      shifts = shifts.filter((s) => s.attendantIds.includes(id) || (id.includes("attendant") && s.attendantIds.some((a) => a.includes("op-01"))));
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      shifts = shifts.filter((s) => s.name.toLowerCase().includes(q) || s.shiftCode.toLowerCase().includes(q));
    }
    return shifts;
  }

  async getShiftById(shiftId: string): Promise<Shift | null> {
    const { data } = await supabase.from("shifts").select("*").eq("id", shiftId).single();
    return data ? toShift(data) : null;
  }

  async createShift(data: ShiftFormData): Promise<Shift> {
    const now = new Date().toISOString();
    const dateCompact = data.shiftDate.replace(/-/g, "");
    const code = `SH-${dateCompact}-${Math.floor(100 + Math.random() * 900)}`;
    const newShift: Shift = {
      id: `sh-${Date.now()}`,
      stationId: data.stationId,
      shiftCode: code,
      name: data.name.trim(),
      shiftDate: data.shiftDate,
      startTime: data.startTime,
      endTime: data.endTime,
      status: "Scheduled",
      managerId: data.managerId,
      attendantIds: Array.from(new Set(data.attendantIds)),
      notes: data.notes?.trim(),
      createdAt: now,
      updatedAt: now,
    };
    const { error } = await supabase.from("shifts").insert({
      id: newShift.id, station_id: newShift.stationId, shift_code: newShift.shiftCode,
      name: newShift.name, shift_date: newShift.shiftDate, start_time: newShift.startTime,
      end_time: newShift.endTime, status: newShift.status, manager_id: newShift.managerId,
      attendant_ids: newShift.attendantIds, notes: newShift.notes ?? null,
      created_at: now, updated_at: now,
    });
    if (error) throw new Error(error.message);
    return newShift;
  }

  async updateShift(shiftId: string, data: ShiftFormData): Promise<Shift> {
    const existing = await this.getShiftById(shiftId);
    if (!existing) throw new Error("Shift not found.");
    const updated: Shift = { ...existing, ...data, attendantIds: Array.from(new Set(data.attendantIds)), updatedAt: new Date().toISOString() };
    const { error } = await supabase.from("shifts").update(toRow(updated)).eq("id", shiftId);
    if (error) throw new Error(error.message);
    return updated;
  }

  async startShift(shiftId: string): Promise<Shift> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("shifts").update({ status: "Open", started_at: now, updated_at: now }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async submitShift(shiftId: string, notes?: string): Promise<Shift> {
    const now = new Date().toISOString();
    const existing = await this.getShiftById(shiftId);
    if (!existing) throw new Error("Shift not found.");
    const updatedNotes = notes ? (existing.notes ? `${existing.notes} | Note: ${notes}` : notes) : existing.notes;
    const { data, error } = await supabase.from("shifts").update({ status: "Submitted", submitted_at: now, updated_at: now, notes: updatedNotes ?? null }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async beginVerification(shiftId: string): Promise<Shift> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("shifts").update({ status: "Under Verification", updated_at: now }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async verifyShift(shiftId: string, notes?: string): Promise<Shift> {
    const now = new Date().toISOString();
    const existing = await this.getShiftById(shiftId);
    if (!existing) throw new Error("Shift not found.");
    const updatedNotes = notes ? (existing.notes ? `${existing.notes} | Verification: ${notes}` : notes) : existing.notes;
    const { data, error } = await supabase.from("shifts").update({ status: "Verified", verified_at: now, updated_at: now, notes: updatedNotes ?? null }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async returnShiftForRevision(shiftId: string, notes: string): Promise<Shift> {
    const now = new Date().toISOString();
    const existing = await this.getShiftById(shiftId);
    if (!existing) throw new Error("Shift not found.");
    const updatedNotes = existing.notes ? `${existing.notes} | Revision requested: ${notes}` : `Revision requested: ${notes}`;
    const { data, error } = await supabase.from("shifts").update({ status: "Open", updated_at: now, notes: updatedNotes }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async closeShift(shiftId: string): Promise<Shift> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("shifts").update({ status: "Closed", closed_at: now, updated_at: now }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async cancelShift(shiftId: string, reason?: string): Promise<Shift> {
    const now = new Date().toISOString();
    const existing = await this.getShiftById(shiftId);
    if (!existing) throw new Error("Shift not found.");
    const updatedNotes = reason ? (existing.notes ? `${existing.notes} | Cancelled: ${reason}` : `Cancelled: ${reason}`) : existing.notes;
    const { data, error } = await supabase.from("shifts").update({ status: "Cancelled", cancelled_at: now, updated_at: now, notes: updatedNotes ?? null }).eq("id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toShift(data);
  }

  async getShiftSummary(filter?: { stationId?: string }): Promise<ShiftSummaryMetrics> {
    let query = supabase.from("shifts").select("status");
    if (filter?.stationId && filter.stationId !== "ALL") query = query.eq("station_id", filter.stationId);
    const { data } = await query;
    const list = data || [];
    return {
      totalShifts: list.length,
      openShifts: list.filter((s) => s.status === "Open").length,
      pendingVerification: list.filter((s) => s.status === "Submitted" || s.status === "Under Verification").length,
      closedShifts: list.filter((s) => s.status === "Closed").length,
      scheduledShifts: list.filter((s) => s.status === "Scheduled").length,
    };
  }
}

export const shiftService: IShiftService = new SupabaseShiftService();
