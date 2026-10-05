import { FuelTypeRef } from "./dispenser";

/**
 * BunkOS Fuel Receipt / Tanker Delivery Domain Types (Module 15)
 * Records incoming fuel delivered to a station from a supplier/tanker.
 *
 * Workflow: Supplier → Tanker Delivery → Station → Tank → Fuel Received → Inventory
 *
 * Integration: Inventory module references receipts via:
 *   referenceType: "FUEL_RECEIPT"
 *   referenceId: receipt.id
 */

/**
 * Controlled delivery receipt lifecycle statuses.
 *
 * Draft → Received → Under Verification → Verified
 * Exception: Received/Under Verification → Discrepancy → Verified/Returned
 */
export type FuelReceiptStatus =
  | "Draft"
  | "Received"
  | "Under Verification"
  | "Verified"
  | "Discrepancy"
  | "Returned";

/**
 * Core Fuel Receipt / Tanker Delivery entity.
 * References existing Station, Supplier, Tank, and User entities by ID.
 */
export interface FuelReceipt {
  id: string;
  stationId: string;
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  deliveryNumber: string;
  tankerNumber: string;
  driverName?: string;
  deliveryDate: string; // ISO 8601
  receivingTankId: string;
  fuelType: FuelTypeRef;
  expectedQuantity: number; // Litres
  receivedQuantity: number; // Litres
  unit: "Litres" | "KG";
  variance: number; // receivedQuantity - expectedQuantity (can be negative)
  status: FuelReceiptStatus;
  receivedBy: string; // User ID
  verifiedBy?: string; // User ID
  verifiedAt?: string; // ISO 8601
  returnedBy?: string; // User ID
  returnedAt?: string; // ISO 8601
  returnReason?: string;
  discrepancyReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Form payload for creating or updating a Fuel Receipt.
 */
export interface FuelReceiptFormData {
  stationId: string;
  supplierId: string;
  deliveryNumber: string;
  tankerNumber: string;
  driverName?: string;
  deliveryDate: string;
  receivingTankId: string;
  expectedQuantity: number;
  receivedQuantity: number;
  notes?: string;
}

/**
 * Form payload for recording a discrepancy against a receipt.
 */
export interface FuelReceiptDiscrepancyData {
  discrepancyReason: string;
  notes?: string;
}

/**
 * Form payload for verification or return-for-correction action.
 */
export interface FuelReceiptVerificationData {
  action: "verify" | "return";
  returnReason?: string; // Required when action is "return"
}

/**
 * Filter parameters for fuel receipt list queries.
 */
export interface FuelReceiptFilter {
  stationId?: string | "ALL";
  supplierId?: string | "ALL";
  fuelTypeId?: string | "ALL";
  status?: FuelReceiptStatus | "ALL";
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

/**
 * Aggregated summary metrics for fuel receipt dashboard.
 */
export interface FuelReceiptSummaryMetrics {
  totalDeliveries: number;
  totalFuelReceived: number; // Litres
  pendingVerification: number;
  discrepancyDeliveries: number;
  verifiedDeliveries: number;
}

/**
 * Sort options for fuel receipt table.
 */
export type FuelReceiptSortField =
  | "deliveryNumber"
  | "deliveryDate"
  | "supplierName"
  | "fuelType"
  | "expectedQuantity"
  | "receivedQuantity"
  | "variance"
  | "status"
  | "updatedAt";

export type FuelReceiptSortDirection = "asc" | "desc";
