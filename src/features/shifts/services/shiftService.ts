import {
  Shift,
  ShiftFormData,
  ShiftFilter,
  ShiftSummaryMetrics,
} from "@/types/shift";
import { mockShifts } from "@/mocks/shifts/shiftMockData";

/**
 * Service contract for Shift Management operations.
 * Strictly decoupled from direct FastAPI backend endpoints.
 */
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

/**
 * In-memory Mock implementation of IShiftService.
 */
export class MockShiftService implements IShiftService {
  private shifts: Shift[] = JSON.parse(JSON.stringify(mockShifts));

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getShifts(filter?: ShiftFilter): Promise<Shift[]> {
    await this.delay();
    let result = [...this.shifts];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((s) => s.stationId === filter.stationId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((s) => s.status === filter.status);
    }

    if (filter?.date && filter.date.trim()) {
      result = result.filter((s) => s.shiftDate === filter.date);
    }

    if (filter?.managerId) {
      const mgrId = filter.managerId;
      result = result.filter(
        (s) => s.managerId === mgrId || (mgrId.includes("manager") && s.managerId.includes("mgr"))
      );
    }

    if (filter?.attendantId) {
      const attId = filter.attendantId;
      result = result.filter(
        (s) =>
          s.attendantIds.includes(attId) ||
          (attId.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
      );
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.shiftCode.toLowerCase().includes(q) ||
          s.notes?.toLowerCase().includes(q)
      );
    }

    // Sort default descending by shiftDate then startTime
    result.sort((a, b) => {
      const dateCmp = new Date(b.shiftDate).getTime() - new Date(a.shiftDate).getTime();
      if (dateCmp !== 0) return dateCmp;
      return b.startTime.localeCompare(a.startTime);
    });

    return JSON.parse(JSON.stringify(result));
  }

  async getShiftById(shiftId: string): Promise<Shift | null> {
    await this.delay(100);
    const item = this.shifts.find((s) => s.id === shiftId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async createShift(data: ShiftFormData): Promise<Shift> {
    await this.delay(200);

    if (!data.stationId) {
      throw new Error("Fuel station is required.");
    }
    if (!data.name || !data.name.trim()) {
      throw new Error("Shift name is required.");
    }
    if (!data.shiftDate) {
      throw new Error("Shift date is required.");
    }
    if (!data.startTime || !data.endTime) {
      throw new Error("Start and End times are required.");
    }
    if (!data.managerId) {
      throw new Error("Station Manager is required.");
    }
    if (!data.attendantIds || data.attendantIds.length === 0) {
      throw new Error("At least one pump attendant must be assigned to the shift.");
    }

    const now = new Date().toISOString();
    const dateCompact = data.shiftDate.replace(/-/g, "");
    const randomSuffix = String(Math.floor(100 + Math.random() * 900));
    const generatedCode = `SH-${dateCompact}-${randomSuffix}`;

    const newShift: Shift = {
      id: `sh-${String(Date.now()).slice(-5)}`,
      stationId: data.stationId,
      shiftCode: generatedCode,
      name: data.name.trim(),
      shiftDate: data.shiftDate,
      startTime: data.startTime,
      endTime: data.endTime,
      status: "Scheduled",
      managerId: data.managerId,
      attendantIds: Array.from(new Set(data.attendantIds)),
      notes: data.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.shifts.unshift(newShift);
    return JSON.parse(JSON.stringify(newShift));
  }

  async updateShift(shiftId: string, data: ShiftFormData): Promise<Shift> {
    await this.delay(200);

    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) {
      throw new Error(`Shift with ID "${shiftId}" not found.`);
    }

    const current = this.shifts[index];
    if (current.status === "Closed" || current.status === "Cancelled") {
      throw new Error(`Cannot edit a shift that is already ${current.status}.`);
    }

    const updated: Shift = {
      ...current,
      stationId: data.stationId || current.stationId,
      name: data.name.trim(),
      shiftDate: data.shiftDate,
      startTime: data.startTime,
      endTime: data.endTime,
      managerId: data.managerId,
      attendantIds: Array.from(new Set(data.attendantIds)),
      notes: data.notes?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async startShift(shiftId: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Scheduled") {
      throw new Error(`Cannot start shift from current status "${current.status}".`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Open",
      startedAt: now,
      updatedAt: now,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async submitShift(shiftId: string, notes?: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Open") {
      throw new Error(`Cannot submit shift from current status "${current.status}".`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Submitted",
      submittedAt: now,
      updatedAt: now,
      notes: notes ? (current.notes ? `${current.notes} | Note: ${notes}` : notes) : current.notes,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async beginVerification(shiftId: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Submitted") {
      throw new Error(`Cannot begin verification for shift with status "${current.status}".`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Under Verification",
      updatedAt: now,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async verifyShift(shiftId: string, notes?: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Under Verification" && current.status !== "Submitted") {
      throw new Error(`Cannot verify shift from current status "${current.status}".`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Verified",
      verifiedAt: now,
      updatedAt: now,
      notes: notes ? (current.notes ? `${current.notes} | Verification: ${notes}` : notes) : current.notes,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async returnShiftForRevision(shiftId: string, notes: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Under Verification" && current.status !== "Submitted") {
      throw new Error(`Cannot return shift from status "${current.status}".`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Open",
      updatedAt: now,
      notes: current.notes ? `${current.notes} | Revision requested: ${notes}` : `Revision requested: ${notes}`,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async closeShift(shiftId: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Verified") {
      throw new Error(`Cannot close shift that is not in "Verified" status.`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Closed",
      closedAt: now,
      updatedAt: now,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async cancelShift(shiftId: string, reason?: string): Promise<Shift> {
    await this.delay(150);
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) throw new Error("Shift not found.");

    const current = this.shifts[index];
    if (current.status !== "Scheduled") {
      throw new Error(`Cannot cancel a shift that is "${current.status}". Only scheduled shifts can be cancelled.`);
    }

    const now = new Date().toISOString();
    const updated: Shift = {
      ...current,
      status: "Cancelled",
      cancelledAt: now,
      updatedAt: now,
      notes: reason ? (current.notes ? `${current.notes} | Cancelled: ${reason}` : `Cancelled: ${reason}`) : current.notes,
    };
    this.shifts[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async getShiftSummary(filter?: { stationId?: string; managerId?: string; attendantId?: string }): Promise<ShiftSummaryMetrics> {
    await this.delay(50);
    let list = [...this.shifts];

    if (filter?.stationId && filter.stationId !== "ALL") {
      list = list.filter((s) => s.stationId === filter.stationId);
    }
    if (filter?.managerId) {
      const mgrId = filter.managerId;
      list = list.filter((s) => s.managerId === mgrId || (mgrId.includes("manager") && s.managerId.includes("mgr")));
    }
    if (filter?.attendantId) {
      const attId = filter.attendantId;
      list = list.filter(
        (s) => s.attendantIds.includes(attId) || (attId.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
      );
    }

    const totalShifts = list.length;
    const openShifts = list.filter((s) => s.status === "Open").length;
    const pendingVerification = list.filter((s) => s.status === "Submitted" || s.status === "Under Verification").length;
    const closedShifts = list.filter((s) => s.status === "Closed").length;
    const scheduledShifts = list.filter((s) => s.status === "Scheduled").length;

    return {
      totalShifts,
      openShifts,
      pendingVerification,
      closedShifts,
      scheduledShifts,
    };
  }
}

export const shiftService: IShiftService = new MockShiftService();
