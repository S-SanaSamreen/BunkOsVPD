import { BunkOSStatus } from "./common";

/**
 * Compact summary representation of a fuel station used by
 * global navigation, topbar station switchers, and context providers.
 */
export interface FuelStationSummary {
  id: string;
  name: string;
  code: string;
  location: string;
  dealerId: string;
  dealerName: string;
  status: BunkOSStatus;
  dispenserCount: number;
  nozzleCount: number;
  tankCount: number;
}

/**
 * Full domain entity for a Fuel Station managed by a Dealer/Owner.
 */
export interface FuelStation {
  id: string;
  name: string;
  code: string;
  dealerId: string;
  dealerName?: string;
  status: BunkOSStatus;
  operatingStatus: "Open" | "Closed" | "Maintenance";
  address: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  email?: string;
  timezone: string;
  dispenserCount: number;
  nozzleCount: number;
  tankCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload data for creating or updating a fuel station record.
 */
export interface StationFormData {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  email?: string;
  operatingStatus?: "Open" | "Closed" | "Maintenance";
  status?: BunkOSStatus;
}

/**
 * Filter parameters for station list queries.
 */
export interface StationFilter {
  status?: BunkOSStatus | "ALL";
  search?: string;
  city?: string;
}

/**
 * Aggregated metric counters for the dealer's stations overview.
 */
export interface StationSummaryMetrics {
  totalStations: number;
  activeStations: number;
  inactiveStations: number;
  totalDispensers: number;
  totalTanks: number;
}

/**
 * Sorting options for station table.
 */
export type StationSortField = "name" | "code" | "city" | "updatedAt" | "status";
export type SortDirection = "asc" | "desc";
