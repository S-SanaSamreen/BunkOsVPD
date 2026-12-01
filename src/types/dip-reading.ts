import { FuelTypeRef } from "./dispenser";

/**
 * Type of physical underground tank dip measurement.
 */
export type DipReadingType = "OPENING" | "CLOSING" | "INTERMEDIATE";

/**
 * Variance threshold classification comparing physical dip volume against system book stock.
 */
export type DipVarianceStatus = "Normal" | "Warning" | "Critical";

/**
 * Daily physical tank dip meter reading entity.
 * Belongs strictly to a Station -> Underground Storage Tank.
 */
export interface DipReading {
  id: string;
  stationId: string;
  tankId: string;
  tankNumber: string;
  tankName: string;
  fuelType: FuelTypeRef;
  readingDate: string; // YYYY-MM-DD
  readingType: DipReadingType;
  dipLevelCm: number;
  waterLevelMm: number;
  temperatureC?: number;
  densityObserved?: number;
  measuredVolumeLitres: number;
  bookStockLitres: number;
  varianceLitres: number; // measuredVolumeLitres - bookStockLitres
  variancePercent: number;
  varianceStatus: DipVarianceStatus;
  recordedBy: string;
  recordedByName?: string;
  recordedAt: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Individual tank entry inside a daily dip submission form.
 */
export interface DipReadingFormEntry {
  tankId: string;
  dipLevelCm: number;
  waterLevelMm: number;
  temperatureC?: number;
  densityObserved?: number;
  measuredVolumeLitres: number;
  notes?: string;
}

/**
 * Batch payload for logging daily dip readings for one or multiple tanks at a station.
 */
export interface DailyDipBatchFormData {
  stationId: string;
  readingDate: string;
  readingType: DipReadingType;
  recordedBy: string;
  recordedByName?: string;
  entries: DipReadingFormEntry[];
}

/**
 * Filter criteria for querying daily dip readings.
 */
export interface DipReadingFilter {
  stationId?: string;
  tankId?: string | "ALL";
  readingType?: DipReadingType | "ALL";
  varianceStatus?: DipVarianceStatus | "ALL";
  date?: string;
  search?: string;
}

/**
 * Summary KPIs for the Station Manager Daily Dip Readings page.
 */
export interface DipReadingSummaryMetrics {
  todayLoggedCount: number;
  totalTanksCount: number;
  totalMeasuredVolume: number;
  netVarianceLitres: number;
  waterAlertCount: number;
}
