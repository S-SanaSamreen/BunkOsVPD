/**
 * BunkOS Shift Management Domain Types
 * Defines the operational shift entity, lifecycle statuses, form schemas, and filter interfaces.
 */

/**
 * Operational lifecycle statuses for BunkOS Fuel Station Shifts.
 * Follows the strict workflow:
 * Scheduled -> Open -> Submitted -> Under Verification -> Verified -> Closed
 * (with Cancelled allowed for unstarted scheduled shifts)
 */
export type ShiftStatus =
  | "Scheduled"
  | "Open"
  | "Submitted"
  | "Under Verification"
  | "Verified"
  | "Closed"
  | "Cancelled";

/**
 * Domain entity representing an Operational Fuel Station Shift.
 * References station and user IDs without duplicating nested domain entities.
 */
export interface Shift {
  id: string;
  stationId: string;
  shiftCode: string; // e.g., "SH-20260930-M1"
  name: string; // e.g., "Morning Shift - Highway Super Fuels"
  shiftDate: string; // YYYY-MM-DD
  startTime: string; // e.g. "06:00"
  endTime: string; // e.g. "14:00"
  status: ShiftStatus;
  managerId: string;
  attendantIds: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  submittedAt?: string;
  verifiedAt?: string;
  closedAt?: string;
  cancelledAt?: string;
}

/**
 * Payload data for creating or editing a shift record.
 */
export interface ShiftFormData {
  stationId: string;
  name: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  managerId: string;
  attendantIds: string[];
  notes?: string;
}

/**
 * Filter parameters for querying shifts.
 */
export interface ShiftFilter {
  stationId?: string | "ALL";
  status?: ShiftStatus | "ALL";
  date?: string; // YYYY-MM-DD
  search?: string;
  managerId?: string;
  attendantId?: string;
}

/**
 * Summary metrics for shifts overview.
 */
export interface ShiftSummaryMetrics {
  totalShifts: number;
  openShifts: number;
  pendingVerification: number;
  closedShifts: number;
  scheduledShifts: number;
}

/**
 * Sorting options for shift listings.
 */
export type ShiftSortField =
  | "shiftDate"
  | "shiftCode"
  | "stationId"
  | "status"
  | "startTime"
  | "updatedAt";

export type ShiftSortDirection = "asc" | "desc";
