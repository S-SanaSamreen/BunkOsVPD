import {
  LubricantCatalogInput,
  LubricantCategory,
  LubricantFilter,
  LubricantPackOption,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
  LubricantSummaryMetrics,
} from "@/types/lubricants";
import {
  DEFAULT_LUBRICANT_CATALOG,
  INITIAL_LUBRICANT_SALES,
  LUBRICANT_CATEGORIES,
  LUBRICANT_SUGGESTIONS,
} from "@/mocks/lubricants/lubricantMockData";

const STORAGE_KEY = "bunkos_lubricant_sales_v4";
const CATALOG_STORAGE_KEY = "bunkos_lubricant_catalog_v2";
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

function buildPackOption(input: LubricantCatalogInput, packId = "pack-custom"): LubricantPackOption {
  const netQty = Math.max(0.01, Number(input.netQuantity) || 1);
  const isWeight = input.netUnit === "g" || input.netUnit === "kg";
  const baseUnit: "ml" | "g" = isWeight ? "g" : "ml";
  const baseQuantity =
    input.netUnit === "L" || input.netUnit === "kg"
      ? netQty * 1000
      : netQty;

  return {
    id: packId,
    label: input.packLabel.trim() || `${netQty}${input.netUnit}`,
    unitKind: input.unitKind,
    unitLabel: input.unitLabel.trim() || input.unitKind,
    netQuantity: netQty,
    netUnit: input.netUnit,
    baseQuantity,
    baseUnit,
    defaultRate: Math.max(0, Number(input.defaultRate) || 0),
  };
}

class LubricantService {
  private memoryFallback: LubricantSaleEntry[] = JSON.parse(
    JSON.stringify(INITIAL_LUBRICANT_SALES)
  );

  private catalogMemoryFallback: LubricantProduct[] = JSON.parse(
    JSON.stringify(DEFAULT_LUBRICANT_CATALOG)
  );

  private readCatalogStore(): LubricantProduct[] {
    if (typeof window === "undefined") {
      return JSON.parse(JSON.stringify(this.catalogMemoryFallback));
    }
    try {
      const raw = window.localStorage.getItem(CATALOG_STORAGE_KEY);
      if (!raw) {
        window.localStorage.setItem(
          CATALOG_STORAGE_KEY,
          JSON.stringify(DEFAULT_LUBRICANT_CATALOG)
        );
        return JSON.parse(JSON.stringify(DEFAULT_LUBRICANT_CATALOG));
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed
        : JSON.parse(JSON.stringify(DEFAULT_LUBRICANT_CATALOG));
    } catch {
      return JSON.parse(JSON.stringify(this.catalogMemoryFallback));
    }
  }

  private writeCatalogStore(catalog: LubricantProduct[]): void {
    this.catalogMemoryFallback = JSON.parse(JSON.stringify(catalog));
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(catalog));
        window.dispatchEvent(new CustomEvent(LUBRICANTS_UPDATED_EVENT));
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  private readStore(): LubricantSaleEntry[] {
    if (typeof window === "undefined") {
      return JSON.parse(JSON.stringify(this.memoryFallback));
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(INITIAL_LUBRICANT_SALES)
        );
        return JSON.parse(JSON.stringify(INITIAL_LUBRICANT_SALES));
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return JSON.parse(JSON.stringify(this.memoryFallback));
    }
  }

  private writeStore(entries: LubricantSaleEntry[]): void {
    this.memoryFallback = JSON.parse(JSON.stringify(entries));
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        window.dispatchEvent(new CustomEvent(LUBRICANTS_UPDATED_EVENT));
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  getCatalog(): LubricantProduct[] {
    return this.readCatalogStore();
  }

  getSuggestions(): LubricantProduct[] {
    return LUBRICANT_SUGGESTIONS;
  }

  async addCatalogProduct(input: LubricantCatalogInput): Promise<LubricantProduct> {
    const name = input.name.trim();
    if (!name) {
      throw new Error("Lubricant name is required.");
    }

    const catalog = this.readCatalogStore();
    const duplicate = catalog.find(
      (item) => item.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`"${name}" is already in the Bunk Lubricant Catalog.`);
    }

    const packOptions =
      input.packOptions && input.packOptions.length > 0
        ? input.packOptions
        : [buildPackOption(input, `pack-${Date.now()}`)];

    const newProduct: LubricantProduct = {
      id: `lub-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      category: input.category,
      subCategory: input.subCategory.trim() || input.category,
      gradeOrVariant: input.gradeOrVariant.trim() || "Standard",
      vehicleApplication: input.vehicleApplication.trim() || "All Compatible Vehicles",
      defaultPackId: packOptions[0].id,
      packOptions,
    };

    const next = [newProduct, ...catalog];
    this.writeCatalogStore(next);
    return newProduct;
  }

  async updateCatalogProduct(
    id: string,
    input: LubricantCatalogInput
  ): Promise<LubricantProduct> {
    const name = input.name.trim();
    if (!name) {
      throw new Error("Lubricant name is required.");
    }

    const catalog = this.readCatalogStore();
    const idx = catalog.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error("Lubricant product not found in catalog.");
    }

    const existing = catalog[idx];
    const primaryPack = buildPackOption(
      input,
      existing.packOptions[0]?.id || existing.defaultPackId || "pack-primary"
    );

    const updatedPacks =
      input.packOptions && input.packOptions.length > 0
        ? input.packOptions
        : [primaryPack, ...existing.packOptions.slice(1)];

    const updated: LubricantProduct = {
      ...existing,
      name,
      category: input.category,
      subCategory: input.subCategory.trim() || existing.subCategory,
      gradeOrVariant: input.gradeOrVariant.trim() || existing.gradeOrVariant,
      vehicleApplication:
        input.vehicleApplication.trim() || existing.vehicleApplication,
      defaultPackId: updatedPacks[0]?.id || existing.defaultPackId,
      packOptions: updatedPacks,
    };

    catalog[idx] = updated;
    this.writeCatalogStore(catalog);
    return updated;
  }

  async deleteCatalogProduct(id: string): Promise<void> {
    const catalog = this.readCatalogStore().filter((p) => p.id !== id);
    this.writeCatalogStore(catalog);
  }

  async getEntries(filter?: LubricantFilter): Promise<LubricantSaleEntry[]> {
    let items = this.readStore();

    if (filter?.stationId && filter.stationId !== "ALL") {
      items = items.filter((item) => item.stationId === filter.stationId);
    }
    if (filter?.category && filter.category !== "ALL") {
      items = items.filter((item) => item.category === filter.category);
    }
    if (filter?.status && filter.status !== "ALL") {
      items = items.filter((item) => item.status === filter.status);
    }
    if (filter?.saleDate && filter.saleDate.trim()) {
      items = items.filter((item) => item.saleDate === filter.saleDate);
    }
    if (filter?.attendantId && filter.attendantId !== "ALL") {
      items = items.filter((item) => item.attendantId === filter.attendantId);
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      items = items.filter(
        (item) =>
          item.productName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.subCategory.toLowerCase().includes(q) ||
          item.gradeOrVariant.toLowerCase().includes(q) ||
          item.packLabel.toLowerCase().includes(q) ||
          item.attendantName.toLowerCase().includes(q) ||
          item.shiftCode.toLowerCase().includes(q) ||
          item.notes?.toLowerCase().includes(q)
      );
    }

    items.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return items;
  }

  async saveOrUpdateBatch(
    inputs: LubricantSaleInput[],
    submitToManager: boolean
  ): Promise<LubricantSaleEntry[]> {
    const entries = this.readStore();
    const activeCatalog = this.readCatalogStore();
    const findProduct = (pid: string) =>
      activeCatalog.find((p) => p.id === pid) ||
      LUBRICANT_SUGGESTIONS.find((p) => p.id === pid);

    const now = new Date().toISOString();
    const savedEntries: LubricantSaleEntry[] = [];

    for (const input of inputs) {
      const product = findProduct(input.productId);
      if (!product) continue;

      const openingQty = Number(input.openingQty);
      const closingQty = Number(input.closingQty);

      if (Number.isNaN(openingQty) || Number.isNaN(closingQty)) {
        throw new Error(
          `Opening and Closing counts must be valid numbers for ${product.name}.`
        );
      }
      if (openingQty < 0 || closingQty < 0) {
        throw new Error(
          `Opening and Closing stock cannot be negative for ${product.name}.`
        );
      }
      if (closingQty > openingQty) {
        throw new Error(
          `Closing stock (${closingQty}) cannot be greater than Opening stock (${openingQty}) for ${product.name}.`
        );
      }
    }

    for (const input of inputs) {
      const openingQty = Math.max(0, Number(input.openingQty) || 0);
      const closingQty = Math.max(0, Number(input.closingQty) || 0);
      const soldQty = openingQty - closingQty;
      if (openingQty <= 0 && closingQty <= 0) continue;

      const product = findProduct(input.productId);
      if (!product) continue;

      const pack =
        product.packOptions.find((pk) => pk.id === input.packOptionId) ||
        product.packOptions[0];

      const unitRate =
        input.unitRate !== undefined && !Number.isNaN(Number(input.unitRate))
          ? Math.max(0, Number(input.unitRate))
          : pack.defaultRate;

      const totalBaseQuantity = soldQty * pack.baseQuantity;
      const totalAmount = Number((soldQty * unitRate).toFixed(2));
      const targetStatus = submitToManager
        ? "Submitted"
        : input.status || "Draft";

      const existingIdx = entries.findIndex(
        (e) =>
          e.stationId === input.stationId &&
          e.saleDate === input.saleDate &&
          e.productId === input.productId &&
          e.packOptionId === pack.id
      );

      if (existingIdx !== -1) {
        const existing = entries[existingIdx];
        const updated: LubricantSaleEntry = {
          ...existing,
          attendantId: input.attendantId,
          attendantName: input.attendantName,
          packLabel: pack.label,
          unitKind: pack.unitKind,
          unitLabel: pack.unitLabel,
          openingQty,
          closingQty,
          soldQty,
          basePerUnit: pack.baseQuantity,
          baseUnit: pack.baseUnit,
          totalBaseQuantity,
          unitRate,
          totalAmount,
          notes: input.notes ?? existing.notes,
          status: targetStatus,
          updatedAt: now,
          submittedAt: submitToManager ? now : existing.submittedAt,
        };
        entries[existingIdx] = updated;
        savedEntries.push(updated);
      } else {
        const created: LubricantSaleEntry = {
          id: `lub-sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          stationId: input.stationId,
          shiftId: input.shiftId,
          shiftCode: input.shiftCode,
          saleDate: input.saleDate,
          attendantId: input.attendantId,
          attendantName: input.attendantName,
          productId: product.id,
          productName: product.name,
          category: product.category,
          subCategory: product.subCategory,
          gradeOrVariant: product.gradeOrVariant,
          packOptionId: pack.id,
          packLabel: pack.label,
          unitKind: pack.unitKind,
          unitLabel: pack.unitLabel,
          openingQty,
          closingQty,
          soldQty,
          basePerUnit: pack.baseQuantity,
          baseUnit: pack.baseUnit,
          totalBaseQuantity,
          unitRate,
          totalAmount,
          notes: input.notes,
          status: targetStatus,
          createdAt: now,
          updatedAt: now,
          submittedAt: submitToManager ? now : undefined,
        };
        entries.unshift(created);
        savedEntries.push(created);
      }
    }

    this.writeStore(entries);
    return savedEntries;
  }

  async deleteEntry(id: string): Promise<void> {
    const entries = this.readStore().filter((e) => e.id !== id);
    this.writeStore(entries);
  }

  async verifyEntry(
    id: string,
    verifiedBy: string,
    managerNotes?: string
  ): Promise<LubricantSaleEntry | null> {
    const entries = this.readStore();
    const idx = entries.findIndex((e) => e.id === id);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const updated: LubricantSaleEntry = {
      ...entries[idx],
      status: "Verified",
      verifiedAt: now,
      verifiedBy,
      managerNotes: managerNotes || entries[idx].managerNotes,
      updatedAt: now,
    };
    entries[idx] = updated;
    this.writeStore(entries);
    return updated;
  }

  async returnEntry(
    id: string,
    managerNotes: string
  ): Promise<LubricantSaleEntry | null> {
    const entries = this.readStore();
    const idx = entries.findIndex((e) => e.id === id);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const updated: LubricantSaleEntry = {
      ...entries[idx],
      status: "Returned",
      managerNotes,
      updatedAt: now,
    };
    entries[idx] = updated;
    this.writeStore(entries);
    return updated;
  }

  async verifyAllSubmitted(
    stationId: string,
    verifiedBy: string
  ): Promise<number> {
    const entries = this.readStore();
    const now = new Date().toISOString();
    let count = 0;

    const updated = entries.map((e) => {
      if (e.stationId === stationId && e.status === "Submitted") {
        count += 1;
        return {
          ...e,
          status: "Verified" as const,
          verifiedAt: now,
          verifiedBy,
          updatedAt: now,
        };
      }
      return e;
    });

    this.writeStore(updated);
    return count;
  }

  async getSummary(filter?: LubricantFilter): Promise<LubricantSummaryMetrics> {
    const items = await this.getEntries(filter);

    const categoryTotals = LUBRICANT_CATEGORIES.reduce(
      (acc, cat) => {
        acc[cat] = { units: 0, revenue: 0 };
        return acc;
      },
      {} as Record<LubricantCategory, { units: number; revenue: number }>
    );

    let totalOpeningQty = 0;
    let totalClosingQty = 0;
    let totalSoldQty = 0;
    let totalLiquidMl = 0;
    let totalGreaseGrams = 0;
    let totalPacketsSold = 0;
    let totalRevenue = 0;
    let pendingVerificationCount = 0;
    let verifiedCount = 0;
    let returnedCount = 0;
    let draftCount = 0;

    for (const item of items) {
      totalOpeningQty += item.openingQty;
      totalClosingQty += item.closingQty;
      totalSoldQty += item.soldQty;

      if (item.baseUnit === "ml") {
        totalLiquidMl += item.totalBaseQuantity;
      } else {
        totalGreaseGrams += item.totalBaseQuantity;
      }

      if (item.unitKind === "packets") {
        totalPacketsSold += item.soldQty;
      }

      totalRevenue += item.totalAmount;

      if (item.status === "Submitted") pendingVerificationCount += 1;
      else if (item.status === "Verified") verifiedCount += 1;
      else if (item.status === "Returned") returnedCount += 1;
      else if (item.status === "Draft") draftCount += 1;

      if (categoryTotals[item.category]) {
        categoryTotals[item.category].units += item.soldQty;
        categoryTotals[item.category].revenue += item.totalAmount;
      }
    }

    return {
      totalEntries: items.length,
      totalOpeningQty,
      totalClosingQty,
      totalSoldQty,
      totalLiquidMl,
      totalGreaseGrams,
      totalPacketsSold,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      pendingVerificationCount,
      verifiedCount,
      returnedCount,
      draftCount,
      categoryTotals,
    };
  }
}

export const lubricantService = new LubricantService();
