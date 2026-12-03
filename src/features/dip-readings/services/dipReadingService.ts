import {
  DipReading,
  DailyDipBatchFormData,
  DipReadingFilter,
  DipReadingSummaryMetrics,
} from "@/types/dip-reading";
import { apiClient, buildQueryString } from "@/lib/api/client";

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

export class FastAPIDipReadingService implements IDipReadingService {
  async getDipReadings(filter?: DipReadingFilter): Promise<DipReading[]> {
    const stationId =
      filter?.stationId && filter.stationId !== "ALL" ? filter.stationId : "stn-01";
    let result = await apiClient.get<DipReading[]>(
      `/stations/${stationId}/dip-readings${buildQueryString({
        tankId: filter?.tankId,
        readingType: filter?.readingType,
        varianceStatus: filter?.varianceStatus,
        date: filter?.date,
      })}`
    );
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.tankNumber.toLowerCase().includes(q) ||
          r.tankName.toLowerCase().includes(q) ||
          r.fuelType.name.toLowerCase().includes(q) ||
          r.fuelType.code.toLowerCase().includes(q) ||
          (r.recordedByName && r.recordedByName.toLowerCase().includes(q)) ||
          (r.notes && r.notes.toLowerCase().includes(q))
      );
    }
    return result;
  }

  async getSummary(stationId: string, date?: string): Promise<DipReadingSummaryMetrics> {
    return apiClient.get<DipReadingSummaryMetrics>(
      `/stations/${stationId}/dip-readings/summary${buildQueryString({ date })}`
    );
  }

  async submitBatchDipReadings(data: DailyDipBatchFormData): Promise<DipReading[]> {
    return apiClient.post<DipReading[]>(
      `/stations/${data.stationId}/dip-readings/batch`,
      data
    );
  }
}

export const dipReadingService: IDipReadingService = new FastAPIDipReadingService();
