import {
  DipReading,
  DailyDipBatchFormData,
  DipReadingFilter,
  DipReadingSummaryMetrics,
} from "@/types/dip-reading";
import { apiFetch } from "@/lib/api/client";

export interface IDipReadingService {
  getDipReadings(filter?: DipReadingFilter): Promise<DipReading[]>;
  getSummary(stationId: string, date?: string): Promise<DipReadingSummaryMetrics>;
  submitBatchDipReadings(data: DailyDipBatchFormData): Promise<DipReading[]>;
}

/**
 * Estimates calibrated tank volume (Litres) from a dip rod height (cm)
 * using a standard horizontal cylindrical tank approximation (~250 cm diameter).
 * Managers can override this value with the exact tank calibration chart figure.
 */
export function estimateDipVolumeLitres(dipLevelCm: number, tankCapacity: number): number {
  if (dipLevelCm <= 0 || tankCapacity <= 0) return 0;
  const maxHeightCm = 250;
  const ratio = Math.min(Math.max(dipLevelCm / maxHeightCm, 0), 1);
  return Math.round(tankCapacity * ratio);
}

export class ApiDipReadingService implements IDipReadingService {
  async getDipReadings(filter?: DipReadingFilter): Promise<DipReading[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.tankId && filter.tankId !== "ALL") params.set("tankId", filter.tankId);
    if (filter?.readingType && filter.readingType !== "ALL") params.set("readingType", filter.readingType);
    if (filter?.varianceStatus && filter.varianceStatus !== "ALL") params.set("varianceStatus", filter.varianceStatus);
    if (filter?.date) params.set("date", filter.date);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    const qs = params.toString();
    return apiFetch<DipReading[]>(`/dip-readings${qs ? `?${qs}` : ""}`);
  }

  async getSummary(stationId: string, date?: string): Promise<DipReadingSummaryMetrics> {
    const params = new URLSearchParams({ stationId });
    if (date) params.set("date", date);
    return apiFetch<DipReadingSummaryMetrics>(`/dip-readings/summary?${params.toString()}`);
  }

  async submitBatchDipReadings(data: DailyDipBatchFormData): Promise<DipReading[]> {
    return apiFetch<DipReading[]>("/dip-readings/batch", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }
}

export { ApiDipReadingService as MockDipReadingService };
export const dipReadingService: IDipReadingService = new ApiDipReadingService();
