import { BunkOSStatus } from "./common";

/**
 * Fuel Supplier / Vendor entity representing an oil marketing company (OMC)
 * or authorized bulk petroleum terminal supplier.
 * Belongs strictly to a Dealer / Organization.
 */
export interface FuelSupplier {
  id: string;
  dealerId: string;
  name: string;
  code: string; // Unique within dealer organization (e.g. "SUP-IOCL-01")
  contactPerson: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  status: BunkOSStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Form payload for creating or updating a Supplier record.
 */
export interface SupplierFormData {
  name: string;
  code: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  status?: BunkOSStatus;
}

/**
 * Filter options for supplier list queries.
 */
export interface SupplierFilter {
  status?: BunkOSStatus | "ALL";
  city?: string | "ALL";
  search?: string;
}

/**
 * Aggregated metric counters for fuel suppliers overview.
 */
export interface SupplierSummaryMetrics {
  totalSuppliers: number;
  activeSuppliers: number;
  inactiveSuppliers: number;
  locationsCoveredCount: number;
}

/**
 * Sort options for supplier table.
 */
export type SupplierSortField =
  | "name"
  | "code"
  | "contactPerson"
  | "city"
  | "status"
  | "updatedAt";

export type SupplierSortDirection = "asc" | "desc";
