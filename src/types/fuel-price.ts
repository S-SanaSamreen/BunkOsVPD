import { FuelTypeRef } from "./dispenser";

/**
 * Current effective retail selling price for a fuel grade at a specific station.
 */
export interface FuelPrice {
  id: string;
  stationId: string;
  fuelType: FuelTypeRef;
  unit: "Litres" | "KG";
  currentPrice: number;
  previousPrice: number;
  priceChange: number;
  effectiveFrom: string;
  updatedBy: string;
  updatedByName: string;
  referenceNote?: string;
  updatedAt: string;
}

/**
 * Immutable audit record of a fuel price update.
 */
export interface FuelPriceRevision {
  id: string;
  stationId: string;
  fuelType: FuelTypeRef;
  unit: "Litres" | "KG";
  oldPrice: number;
  newPrice: number;
  changeAmount: number;
  changePercent: number;
  effectiveFrom: string;
  updatedBy: string;
  updatedByName: string;
  reason: string;
  createdAt: string;
}

/**
 * Single fuel grade price change item.
 */
export interface FuelPriceUpdateItem {
  fuelTypeId: string;
  newPrice: number;
}

/**
 * Form payload for submitting one or more fuel price updates for a station.
 */
export interface FuelPriceUpdateFormData {
  stationId: string;
  effectiveFrom: string;
  reason: string;
  updatedBy: string;
  updatedByName: string;
  updates: FuelPriceUpdateItem[];
}
