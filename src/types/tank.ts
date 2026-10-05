import { BunkOSStatus } from "./common";
import { FuelTypeRef } from "./dispenser";

export type { FuelTypeRef };

/**
 * Fuel Storage Tank (Underground Storage Tank / UST or Aboveground Tank) entity.
 * Belongs strictly to a Fuel Station and is configured for a specific fuel grade.
 */
export interface FuelTank {
  id: string;
  stationId: string;
  tankNumber: string;
  name: string;
  capacity: number; // Nominal safe filling capacity in Litres (e.g. 20000)
  fuelType: FuelTypeRef;
  operatingStatus: "Open" | "Closed" | "Maintenance";
  status: BunkOSStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Form payload for creating or updating a Tank configuration.
 */
export interface TankFormData {
  tankNumber: string;
  name: string;
  capacity: number;
  fuelTypeId: string;
  operatingStatus: "Open" | "Closed" | "Maintenance";
  status: BunkOSStatus;
}

/**
 * Filter parameters for tank list queries.
 */
export interface TankFilter {
  status?: BunkOSStatus | "ALL";
  fuelTypeId?: string | "ALL";
  search?: string;
}

/**
 * Aggregated metric counters for tank configuration.
 */
export interface TankSummaryMetrics {
  totalTanks: number;
  activeTanks: number;
  inactiveTanks: number;
  totalCapacity: number; // Total combined storage capacity in Litres
  fuelTypesConfiguredCount: number;
}

/**
 * Sort options for tank table.
 */
export type TankSortField = "tankNumber" | "name" | "capacity" | "fuelType" | "status" | "updatedAt";
export type TankSortDirection = "asc" | "desc";
