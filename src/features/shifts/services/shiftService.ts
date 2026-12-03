import { Shift, ShiftFormData, ShiftFilter, ShiftSummaryMetrics } from "@/types/shift";
import { apiClient, buildQueryString } from "@/lib/api/client";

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
  getShiftSummary(filter?: {
    stationId?: string;
    managerId?: string;
    attendantId?: string;
  }): Promise<ShiftSummaryMetrics>;
}

export class FastAPIShiftService implements IShiftService {
  async getShifts(filter?: ShiftFilter): Promise<Shift[]> {
    return apiClient.get<Shift[]>(
      `/shifts${buildQueryString({
        stationId: filter?.stationId,
        status: filter?.status,
        date: filter?.date,
        search: filter?.search,
        managerId: filter?.managerId,
        attendantId: filter?.attendantId,
      })}`
    );
  }

  async getShiftById(shiftId: string): Promise<Shift | null> {
    try {
      return await apiClient.get<Shift>(`/shifts/${shiftId}`);
    } catch {
      return null;
    }
  }

  async createShift(data: ShiftFormData): Promise<Shift> {
    return apiClient.post<Shift>("/shifts", data);
  }

  async updateShift(shiftId: string, data: ShiftFormData): Promise<Shift> {
    return apiClient.put<Shift>(`/shifts/${shiftId}`, data);
  }

  async startShift(shiftId: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/start`);
  }

  async submitShift(shiftId: string, notes?: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/submit`, { notes });
  }

  async beginVerification(shiftId: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/begin-verification`);
  }

  async verifyShift(shiftId: string, notes?: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/verify`, { notes });
  }

  async returnShiftForRevision(shiftId: string, notes: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/return`, { notes, reason: notes });
  }

  async closeShift(shiftId: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/close`);
  }

  async cancelShift(shiftId: string, reason?: string): Promise<Shift> {
    return apiClient.post<Shift>(`/shifts/${shiftId}/cancel`, { reason });
  }

  async getShiftSummary(filter?: {
    stationId?: string;
    managerId?: string;
    attendantId?: string;
  }): Promise<ShiftSummaryMetrics> {
    return apiClient.get<ShiftSummaryMetrics>(
      `/shifts/summary${buildQueryString({
        stationId: filter?.stationId,
      })}`
    );
  }
}

export const shiftService: IShiftService = new FastAPIShiftService();
