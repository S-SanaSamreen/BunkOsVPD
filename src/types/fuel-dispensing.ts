import { FuelTypeRef } from "./dispenser";

/**
 * BunkOS Fuel Dispensing / Sales Operations Domain Types (Module 12)
 * Defines the operational record of fuel dispensed per nozzle during a shift,
 * linking Station -> Shift -> Dispenser -> Nozzle -> Meter Readings -> Dispensed Quantity.
 */

/**
 * Lifecycle status of a fuel dispensing operational record.
 * Follows the workflow:
 * Draft -> Submitted -> Under Review -> Reviewed
 */
export type FuelDispensingStatus =
  | "Draft"
  | "Submitted"
  | "Under Review"
  | "Reviewed";

/**
 * Domain entity representing an operational Fuel Dispensing Record per nozzle.
 * Establishes the link between Opening/Closing Meter Readings and the resulting
 * dispensed volume for the shift.
 */
export interface FuelDispensingRecord {
  id: string;
  stationId: string;
  shiftId: string;
  dispenserId: string;
  nozzleId: string;
  fuelType: FuelTypeRef;
  openingMeterReadingId?: string;
  closingMeterReadingId?: string;
  openingReadingValue?: number;
  closingReadingValue?: number;
  dispensedQuantity?: number; // Informational / calculated volume: closing - opening
  unit: "Litres" | "KG";
  ratePerUnit?: number; // Benchmark reference fuel rate (e.g., INR 96.72 / Ltr)
  grossAmount?: number; // Informational gross value: dispensedQuantity * ratePerUnit
  recordedBy: string; // Attendant user ID
  recordedAt: string;
  status: FuelDispensingStatus;
  reviewedBy?: string; // Station Manager user ID
  reviewedAt?: string;
  notes?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload data for creating or editing an operational dispensing entry.
 */
export interface FuelDispensingFormData {
  stationId: string;
  shiftId: string;
  dispenserId: string;
  nozzleId: string;
  fuelTypeId: string;
  openingReadingValue?: number;
  closingReadingValue?: number;
  dispensedQuantity?: number;
  unit: "Litres" | "KG";
  ratePerUnit?: number;
  notes?: string;
  status: "Draft" | "Submitted";
}

/**
 * Filter parameters for querying fuel dispensing records.
 */
export interface FuelDispensingFilter {
  stationId?: string | "ALL";
  shiftId?: string | "ALL";
  status?: FuelDispensingStatus | "ALL";
  fuelTypeId?: string | "ALL";
  dispenserId?: string | "ALL";
  nozzleId?: string | "ALL";
  attendantId?: string | "ALL";
  date?: string; // YYYY-MM-DD
  search?: string;
}

/**
 * Summary metrics for fuel dispensing overview.
 */
export interface FuelDispensingSummaryMetrics {
  totalRecords: number;
  submitted: number;
  underReview: number;
  reviewed: number;
  draft: number;
  totalDispensedVolume: number;
}

/**
 * Sorting options for fuel dispensing records.
 */
export type FuelDispensingSortField =
  | "recordedAt"
  | "stationId"
  | "shiftId"
  | "dispensedQuantity"
  | "status"
  | "fuelType";

export type FuelDispensingSortDirection = "asc" | "desc";
