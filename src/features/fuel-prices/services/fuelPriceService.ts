import {
  FuelPrice,
  FuelPriceRevision,
  FuelPriceUpdateFormData,
} from "@/types/fuel-price";
import {
  mockFuelPrices,
  mockFuelPriceRevisions,
} from "@/mocks/fuel-prices/fuelPriceMockData";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

const PRICES_STORAGE_KEY = "bunkos_fuel_prices_v1";
const REVISIONS_STORAGE_KEY = "bunkos_fuel_price_revisions_v1";

export interface IFuelPriceService {
  getStationFuelPrices(stationId: string): Promise<FuelPrice[]>;
  getPriceRevisions(
    stationId: string,
    fuelTypeId?: string
  ): Promise<FuelPriceRevision[]>;
  updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]>;
}

export class MockFuelPriceService implements IFuelPriceService {
  private prices: FuelPrice[];
  private revisions: FuelPriceRevision[];

  constructor() {
    this.prices = this.loadFromStorage(PRICES_STORAGE_KEY, mockFuelPrices);
    this.revisions = this.loadFromStorage(
      REVISIONS_STORAGE_KEY,
      mockFuelPriceRevisions
    );
  }

  private loadFromStorage<T>(key: string, fallback: T[]): T[] {
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as T[];
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // Ignore storage read errors
      }
    }
    return [...fallback];
  }

  private persist(): void {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(PRICES_STORAGE_KEY, JSON.stringify(this.prices));
        sessionStorage.setItem(
          REVISIONS_STORAGE_KEY,
          JSON.stringify(this.revisions)
        );
      } catch {
        // Ignore storage write errors
      }
    }
  }

  async getStationFuelPrices(stationId: string): Promise<FuelPrice[]> {
    const stationPrices = this.prices.filter((p) => p.stationId === stationId);
    if (stationPrices.length > 0) {
      return stationPrices;
    }

    // Fallback defaults if a station has no entries yet
    const now = new Date().toISOString();
    return MOCK_FUEL_TYPES.slice(0, 3).map((ft, idx) => ({
      id: `fp-${stationId}-${ft.id}`,
      stationId,
      fuelType: ft,
      unit: "Litres" as const,
      currentPrice: idx === 0 ? 96.72 : idx === 1 ? 89.62 : 104.5,
      previousPrice: idx === 0 ? 96.72 : idx === 1 ? 89.62 : 104.5,
      priceChange: 0,
      effectiveFrom: now,
      updatedBy: "usr-mgr-01",
      updatedByName: "Station Manager",
      referenceNote: "Default station rate",
      updatedAt: now,
    }));
  }

  async getPriceRevisions(
    stationId: string,
    fuelTypeId?: string
  ): Promise<FuelPriceRevision[]> {
    let list = this.revisions.filter((r) => r.stationId === stationId);
    if (fuelTypeId && fuelTypeId !== "ALL") {
      list = list.filter((r) => r.fuelType.id === fuelTypeId);
    }
    return list.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]> {
    const now = new Date().toISOString();
    const updatedList: FuelPrice[] = [];

    for (const item of data.updates) {
      if (isNaN(item.newPrice) || item.newPrice <= 0) continue;
      const roundedNew = Math.round(item.newPrice * 100) / 100;

      const idx = this.prices.findIndex(
        (p) =>
          p.stationId === data.stationId && p.fuelType.id === item.fuelTypeId
      );

      if (idx >= 0) {
        const existing = this.prices[idx];
        if (existing.currentPrice === roundedNew) {
          updatedList.push(existing);
          continue;
        }

        const oldPrice = existing.currentPrice;
        const changeAmount = Math.round((roundedNew - oldPrice) * 100) / 100;
        const changePercent =
          oldPrice > 0
            ? Math.round((changeAmount / oldPrice) * 10000) / 100
            : 0;

        const updatedPrice: FuelPrice = {
          ...existing,
          previousPrice: oldPrice,
          currentPrice: roundedNew,
          priceChange: changeAmount,
          effectiveFrom: data.effectiveFrom || now,
          updatedBy: data.updatedBy,
          updatedByName: data.updatedByName,
          referenceNote: data.reason.trim(),
          updatedAt: now,
        };

        this.prices[idx] = updatedPrice;
        updatedList.push(updatedPrice);

        const revision: FuelPriceRevision = {
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          stationId: data.stationId,
          fuelType: existing.fuelType,
          unit: existing.unit,
          oldPrice,
          newPrice: roundedNew,
          changeAmount,
          changePercent,
          effectiveFrom: data.effectiveFrom || now,
          updatedBy: data.updatedBy,
          updatedByName: data.updatedByName,
          reason: data.reason.trim(),
          createdAt: now,
        };
        this.revisions.unshift(revision);
      } else {
        const fuelType = MOCK_FUEL_TYPES.find((ft) => ft.id === item.fuelTypeId);
        if (!fuelType) continue;

        const unit =
          fuelType.code === "CNG" || fuelType.code === "LPG" ? "KG" : "Litres";

        const createdPrice: FuelPrice = {
          id: `fp-${data.stationId}-${fuelType.id}`,
          stationId: data.stationId,
          fuelType,
          unit,
          currentPrice: roundedNew,
          previousPrice: roundedNew,
          priceChange: 0,
          effectiveFrom: data.effectiveFrom || now,
          updatedBy: data.updatedBy,
          updatedByName: data.updatedByName,
          referenceNote: data.reason.trim(),
          updatedAt: now,
        };
        this.prices.push(createdPrice);
        updatedList.push(createdPrice);

        this.revisions.unshift({
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          stationId: data.stationId,
          fuelType,
          unit,
          oldPrice: 0,
          newPrice: roundedNew,
          changeAmount: roundedNew,
          changePercent: 100,
          effectiveFrom: data.effectiveFrom || now,
          updatedBy: data.updatedBy,
          updatedByName: data.updatedByName,
          reason: data.reason.trim(),
          createdAt: now,
        });
      }
    }

    this.persist();
    return updatedList;
  }
}

export const fuelPriceService: IFuelPriceService = new MockFuelPriceService();
