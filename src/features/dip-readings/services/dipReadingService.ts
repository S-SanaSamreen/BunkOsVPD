import {
  DipReading,
  DailyDipBatchFormData,
  DipReadingFilter,
  DipReadingSummaryMetrics,
} from "@/types/dip-reading";
import {
  mockDipReadings,
  calculateDipVarianceStatus,
} from "@/mocks/dip-readings/dipReadingMockData";
import { mockFuelTanks } from "@/mocks/tanks/tankMockData";
import { inventoryService } from "@/features/inventory/services/inventoryService";

const STORAGE_KEY = "bunkos_daily_dip_readings_v1";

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

export class MockDipReadingService implements IDipReadingService {
  private readings: DipReading[];

  constructor() {
    this.readings = this.loadInitialReadings();
  }

  private loadInitialReadings(): DipReading[] {
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as DipReading[];
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // Ignore storage read errors
      }
    }
    return [...mockDipReadings];
  }

  private persist(): void {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.readings));
      } catch {
        // Ignore storage write errors
      }
    }
  }

  async getDipReadings(filter?: DipReadingFilter): Promise<DipReading[]> {
    let result = [...this.readings];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((r) => r.stationId === filter.stationId);
    }

    if (filter?.tankId && filter.tankId !== "ALL") {
      result = result.filter((r) => r.tankId === filter.tankId);
    }

    if (filter?.readingType && filter.readingType !== "ALL") {
      result = result.filter((r) => r.readingType === filter.readingType);
    }

    if (filter?.varianceStatus && filter.varianceStatus !== "ALL") {
      result = result.filter((r) => r.varianceStatus === filter.varianceStatus);
    }

    if (filter?.date) {
      result = result.filter((r) => r.readingDate === filter.date);
    }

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

    return result.sort(
      (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    );
  }

  async getSummary(stationId: string, date?: string): Promise<DipReadingSummaryMetrics> {
    const targetDate = date || new Date().toISOString().split("T")[0];
    const stationTanks = mockFuelTanks.filter(
      (t) => t.stationId === stationId && t.status === "Active"
    );
    const stationReadings = this.readings.filter((r) => r.stationId === stationId);
    const dateReadings = stationReadings.filter((r) => r.readingDate === targetDate);

    // Count distinct tanks logged for the target date
    const loggedTankIds = new Set(dateReadings.map((r) => r.tankId));

    // Latest reading per tank (preferring target date, fallback to most recent overall)
    const latestByTank = new Map<string, DipReading>();
    const sorted = [...stationReadings].sort(
      (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    );
    for (const r of sorted) {
      if (!latestByTank.has(r.tankId)) {
        latestByTank.set(r.tankId, r);
      }
    }

    let totalMeasuredVolume = 0;
    let netVarianceLitres = 0;
    let waterAlertCount = 0;

    latestByTank.forEach((reading) => {
      totalMeasuredVolume += reading.measuredVolumeLitres;
      netVarianceLitres += reading.varianceLitres;
      if (reading.waterLevelMm > 0) {
        waterAlertCount += 1;
      }
    });

    return {
      todayLoggedCount: loggedTankIds.size,
      totalTanksCount: stationTanks.length,
      totalMeasuredVolume: Math.round(totalMeasuredVolume),
      netVarianceLitres: Math.round(netVarianceLitres * 100) / 100,
      waterAlertCount,
    };
  }

  async submitBatchDipReadings(data: DailyDipBatchFormData): Promise<DipReading[]> {
    const now = new Date().toISOString();
    const saved: DipReading[] = [];

    for (const entry of data.entries) {
      const tank = mockFuelTanks.find((t) => t.id === entry.tankId);
      if (!tank) continue;

      const inv = await inventoryService.getInventoryByTank(tank.id);
      const bookStockLitres = inv ? inv.closingStock : 0;
      const varianceLitres =
        Math.round((entry.measuredVolumeLitres - bookStockLitres) * 100) / 100;
      const variancePercent =
        bookStockLitres > 0
          ? Math.round((varianceLitres / bookStockLitres) * 10000) / 100
          : 0;
      const varianceStatus = calculateDipVarianceStatus(varianceLitres, bookStockLitres);

      const existingIdx = this.readings.findIndex(
        (r) =>
          r.stationId === data.stationId &&
          r.tankId === entry.tankId &&
          r.readingDate === data.readingDate &&
          r.readingType === data.readingType
      );

      const record: DipReading = {
        id:
          existingIdx >= 0
            ? this.readings[existingIdx].id
            : `dip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stationId: data.stationId,
        tankId: tank.id,
        tankNumber: tank.tankNumber,
        tankName: tank.name,
        fuelType: tank.fuelType,
        readingDate: data.readingDate,
        readingType: data.readingType,
        dipLevelCm: entry.dipLevelCm,
        waterLevelMm: entry.waterLevelMm,
        temperatureC: entry.temperatureC,
        densityObserved: entry.densityObserved,
        measuredVolumeLitres: entry.measuredVolumeLitres,
        bookStockLitres,
        varianceLitres,
        variancePercent,
        varianceStatus,
        recordedBy: data.recordedBy,
        recordedByName: data.recordedByName,
        recordedAt: now,
        notes: entry.notes?.trim() || undefined,
        createdAt: existingIdx >= 0 ? this.readings[existingIdx].createdAt : now,
        updatedAt: now,
      };

      if (existingIdx >= 0) {
        this.readings[existingIdx] = record;
      } else {
        this.readings.unshift(record);
      }
      saved.push(record);
    }

    this.persist();
    return saved;
  }
}

export const dipReadingService: IDipReadingService = new MockDipReadingService();
