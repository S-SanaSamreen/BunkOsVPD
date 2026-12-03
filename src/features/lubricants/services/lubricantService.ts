import {
  LubricantCatalogInput,
  LubricantFilter,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
  LubricantSummaryMetrics,
} from "@/types/lubricants";
import {
  DEFAULT_LUBRICANT_CATALOG,
  LUBRICANT_SUGGESTIONS,
} from "@/mocks/lubricants/lubricantMockData";
import { apiClient, buildQueryString } from "@/lib/api/client";

export const LUBRICANTS_UPDATED_EVENT = "bunkos:lubricants-updated";

export function formatLubricantBaseQty(qty: number, unit: "ml" | "g"): string {
  if (unit === "ml") {
    if (qty >= 1000) {
      const litres = qty / 1000;
      return `${Number.isInteger(litres) ? litres : litres.toFixed(2)} L`;
    }
    return `${Math.round(qty)} ml`;
  }
  if (qty >= 1000) {
    const kg = qty / 1000;
    return `${Number.isInteger(kg) ? kg : kg.toFixed(2)} kg`;
  }
  return `${Math.round(qty)} g`;
}

export function formatLubricantEntryQty(
  entry: Pick<
    LubricantSaleEntry,
    "soldQty" | "unitKind" | "unitLabel" | "totalBaseQuantity" | "baseUnit"
  >
): string {
  if (entry.unitKind === "ml" || entry.unitKind === "g") {
    return formatLubricantBaseQty(entry.totalBaseQuantity, entry.baseUnit);
  }
  const baseFormatted = formatLubricantBaseQty(
    entry.totalBaseQuantity,
    entry.baseUnit
  );
  return `${entry.soldQty} ${entry.unitLabel} (${baseFormatted})`;
}

class LubricantService {
  private catalogCache: LubricantProduct[] = [...DEFAULT_LUBRICANT_CATALOG];

  private emitUpdated(): void {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(LUBRICANTS_UPDATED_EVENT));
    }
  }

  getCatalog(): LubricantProduct[] {
    return this.catalogCache;
  }

  getSuggestions(): LubricantProduct[] {
    return LUBRICANT_SUGGESTIONS;
  }

  async fetchCatalog(): Promise<LubricantProduct[]> {
    const items = await apiClient.get<LubricantProduct[]>("/lubricants/catalog");
    this.catalogCache = items;
    return items;
  }

  async addCatalogProduct(input: LubricantCatalogInput): Promise<LubricantProduct> {
    const created = await apiClient.post<LubricantProduct>("/lubricants/catalog", input);
    this.catalogCache = [created, ...this.catalogCache.filter((p) => p.id !== created.id)];
    this.emitUpdated();
    return created;
  }

  async updateCatalogProduct(
    id: string,
    input: LubricantCatalogInput
  ): Promise<LubricantProduct> {
    const updated = await apiClient.put<LubricantProduct>(`/lubricants/catalog/${id}`, input);
    this.catalogCache = this.catalogCache.map((p) => (p.id === id ? updated : p));
    this.emitUpdated();
    return updated;
  }

  async deleteCatalogProduct(id: string): Promise<void> {
    await apiClient.delete(`/lubricants/catalog/${id}`);
    this.catalogCache = this.catalogCache.filter((p) => p.id !== id);
    this.emitUpdated();
  }

  async getEntries(filter?: LubricantFilter): Promise<LubricantSaleEntry[]> {
    let items = await apiClient.get<LubricantSaleEntry[]>(
      `/lubricants/sales${buildQueryString({
        stationId: filter?.stationId,
        category: filter?.category,
        status: filter?.status,
        saleDate: filter?.saleDate,
        search: filter?.search,
      })}`
    );
    if (filter?.attendantId && filter.attendantId !== "ALL") {
      items = items.filter((item) => item.attendantId === filter.attendantId);
    }
    return items;
  }

  async saveOrUpdateBatch(
    inputs: LubricantSaleInput[],
    submitToManager: boolean
  ): Promise<LubricantSaleEntry[]> {
    const saved = await apiClient.put<LubricantSaleEntry[]>("/lubricants/sales/batch", {
      inputs,
      submitToManager,
    });
    this.emitUpdated();
    return saved;
  }

  async deleteEntry(id: string): Promise<void> {
    await apiClient.delete(`/lubricants/sales/${id}`);
    this.emitUpdated();
  }

  async verifyEntry(
    id: string,
    _verifiedBy: string,
    managerNotes?: string
  ): Promise<LubricantSaleEntry | null> {
    const updated = await apiClient.post<LubricantSaleEntry>(
      `/lubricants/sales/${id}/verify`,
      managerNotes ? { managerNotes } : {}
    );
    this.emitUpdated();
    return updated;
  }

  async returnEntry(
    id: string,
    managerNotes: string
  ): Promise<LubricantSaleEntry | null> {
    const updated = await apiClient.post<LubricantSaleEntry>(
      `/lubricants/sales/${id}/return`,
      { managerNotes }
    );
    this.emitUpdated();
    return updated;
  }

  async verifyAllSubmitted(stationId: string, _verifiedBy: string): Promise<number> {
    const res = await apiClient.post<{ verifiedCount: number }>(
      `/lubricants/sales/verify-all${buildQueryString({ stationId })}`
    );
    this.emitUpdated();
    return res.verifiedCount;
  }

  async getSummary(filter?: LubricantFilter): Promise<LubricantSummaryMetrics> {
    return apiClient.get<LubricantSummaryMetrics>(
      `/lubricants/sales/summary${buildQueryString({
        stationId: filter?.stationId,
        saleDate: filter?.saleDate,
      })}`
    );
  }
}

export const lubricantService = new LubricantService();
