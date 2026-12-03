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
import { apiFetch } from "@/lib/api/client";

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

function notifyUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LUBRICANTS_UPDATED_EVENT));
  }
}

function buildFilterParams(filter?: LubricantFilter): string {
  const params = new URLSearchParams();
  if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
  if (filter?.category && filter.category !== "ALL") params.set("category", filter.category);
  if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
  if (filter?.saleDate && filter.saleDate.trim()) params.set("saleDate", filter.saleDate.trim());
  if (filter?.attendantId && filter.attendantId !== "ALL") params.set("attendantId", filter.attendantId);
  if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

class ApiLubricantService {
  private cachedCatalog: LubricantProduct[] = JSON.parse(
    JSON.stringify(DEFAULT_LUBRICANT_CATALOG)
  );

  getCatalog(): LubricantProduct[] {
    return this.cachedCatalog;
  }

  getSuggestions(): LubricantProduct[] {
    return LUBRICANT_SUGGESTIONS;
  }

  async fetchCatalog(): Promise<LubricantProduct[]> {
    const items = await apiFetch<LubricantProduct[]>("/lubricants/catalog");
    this.cachedCatalog = items;
    return items;
  }

  async addCatalogProduct(input: LubricantCatalogInput): Promise<LubricantProduct> {
    const created = await apiFetch<LubricantProduct>("/lubricants/catalog", {
      method: "POST",
      body: JSON.stringify(input),
    });
    this.cachedCatalog = [created, ...this.cachedCatalog];
    notifyUpdated();
    return created;
  }

  async updateCatalogProduct(
    id: string,
    input: LubricantCatalogInput
  ): Promise<LubricantProduct> {
    const updated = await apiFetch<LubricantProduct>(
      `/lubricants/catalog/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      }
    );
    this.cachedCatalog = this.cachedCatalog.map((item) =>
      item.id === id ? updated : item
    );
    notifyUpdated();
    return updated;
  }

  async deleteCatalogProduct(id: string): Promise<void> {
    await apiFetch<{ success: boolean }>(
      `/lubricants/catalog/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    this.cachedCatalog = this.cachedCatalog.filter((p) => p.id !== id);
    notifyUpdated();
  }

  async getEntries(filter?: LubricantFilter): Promise<LubricantSaleEntry[]> {
    return apiFetch<LubricantSaleEntry[]>(`/lubricants/entries${buildFilterParams(filter)}`);
  }

  async saveOrUpdateBatch(
    inputs: LubricantSaleInput[],
    submitToManager: boolean
  ): Promise<LubricantSaleEntry[]> {
    const saved = await apiFetch<LubricantSaleEntry[]>("/lubricants/entries/batch", {
      method: "POST",
      body: JSON.stringify({ entries: inputs, submitToManager }),
    });
    notifyUpdated();
    return saved;
  }

  async deleteEntry(id: string): Promise<void> {
    await apiFetch<{ success: boolean }>(
      `/lubricants/entries/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    notifyUpdated();
  }

  async verifyEntry(
    id: string,
    verifiedBy: string,
    managerNotes?: string
  ): Promise<LubricantSaleEntry | null> {
    const updated = await apiFetch<LubricantSaleEntry>(
      `/lubricants/entries/${encodeURIComponent(id)}/verify`,
      {
        method: "PATCH",
        body: JSON.stringify({ verifiedBy, managerNotes }),
      }
    );
    notifyUpdated();
    return updated;
  }

  async returnEntry(
    id: string,
    managerNotes: string
  ): Promise<LubricantSaleEntry | null> {
    const updated = await apiFetch<LubricantSaleEntry>(
      `/lubricants/entries/${encodeURIComponent(id)}/return`,
      {
        method: "PATCH",
        body: JSON.stringify({ managerNotes }),
      }
    );
    notifyUpdated();
    return updated;
  }

  async verifyAllSubmitted(
    stationId: string,
    verifiedBy: string
  ): Promise<number> {
    const res = await apiFetch<{ verifiedCount: number }>(
      "/lubricants/entries/verify-all",
      {
        method: "POST",
        body: JSON.stringify({ stationId, verifiedBy }),
      }
    );
    notifyUpdated();
    return res.verifiedCount;
  }

  async getSummary(filter?: LubricantFilter): Promise<LubricantSummaryMetrics> {
    return apiFetch<LubricantSummaryMetrics>(`/lubricants/summary${buildFilterParams(filter)}`);
  }
}

export const lubricantService = new ApiLubricantService();
