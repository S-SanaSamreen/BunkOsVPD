import {
  FuelSupplier,
  SupplierFormData,
  SupplierFilter,
  SupplierSummaryMetrics,
} from "@/types/supplier";
import { BunkOSStatus } from "@/types/common";
import { mockFuelSuppliers } from "@/mocks/suppliers/supplierMockData";

/**
 * Service contract for Fuel Supplier / Tanker Vendor configuration operations.
 * Decoupled from direct FastAPI endpoints.
 */
export interface ISupplierService {
  getSuppliers(dealerId: string, filter?: SupplierFilter): Promise<FuelSupplier[]>;
  getSupplierById(dealerId: string, supplierId: string): Promise<FuelSupplier | null>;
  createSupplier(dealerId: string, data: SupplierFormData): Promise<FuelSupplier>;
  updateSupplier(dealerId: string, supplierId: string, data: SupplierFormData): Promise<FuelSupplier>;
  updateSupplierStatus(dealerId: string, supplierId: string, status: BunkOSStatus): Promise<FuelSupplier>;
  getSupplierSummary(dealerId: string): Promise<SupplierSummaryMetrics>;
  getAvailableCities(dealerId: string): Promise<string[]>;
}

/**
 * In-memory Mock implementation of ISupplierService.
 */
export class MockSupplierService implements ISupplierService {
  private suppliers: FuelSupplier[] = JSON.parse(JSON.stringify(mockFuelSuppliers));

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getSuppliers(dealerId: string, filter?: SupplierFilter): Promise<FuelSupplier[]> {
    await this.delay();
    let result = this.suppliers.filter((s) => s.dealerId === dealerId);

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((s) => s.status === filter.status);
    }

    if (filter?.city && filter.city !== "ALL") {
      result = result.filter((s) => s.city.toLowerCase() === filter.city?.toLowerCase());
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.contactPerson.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.state.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async getSupplierById(dealerId: string, supplierId: string): Promise<FuelSupplier | null> {
    await this.delay(100);
    const item = this.suppliers.find((s) => s.dealerId === dealerId && s.id === supplierId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async createSupplier(dealerId: string, data: SupplierFormData): Promise<FuelSupplier> {
    await this.delay(200);

    const duplicate = this.suppliers.find(
      (s) =>
        s.dealerId === dealerId &&
        s.code.trim().toLowerCase() === data.code.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Supplier code "${data.code}" is already in use by another supplier.`);
    }

    const now = new Date().toISOString();
    const newSupplier: FuelSupplier = {
      id: `sup-${String(Date.now()).slice(-4)}`,
      dealerId,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      contactPerson: data.contactPerson.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || undefined,
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      postalCode: data.postalCode.trim(),
      status: data.status || "Active",
      createdAt: now,
      updatedAt: now,
    };

    this.suppliers.push(newSupplier);
    return JSON.parse(JSON.stringify(newSupplier));
  }

  async updateSupplier(
    dealerId: string,
    supplierId: string,
    data: SupplierFormData
  ): Promise<FuelSupplier> {
    await this.delay(200);

    const index = this.suppliers.findIndex((s) => s.dealerId === dealerId && s.id === supplierId);
    if (index === -1) {
      throw new Error(`Supplier with ID "${supplierId}" not found.`);
    }

    const conflict = this.suppliers.find(
      (s) =>
        s.dealerId === dealerId &&
        s.id !== supplierId &&
        s.code.trim().toLowerCase() === data.code.trim().toLowerCase()
    );
    if (conflict) {
      throw new Error(`Supplier code "${data.code}" is already used by another supplier.`);
    }

    const current = this.suppliers[index];
    const updated: FuelSupplier = {
      ...current,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      contactPerson: data.contactPerson.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || undefined,
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      postalCode: data.postalCode.trim(),
      status: data.status || current.status,
      updatedAt: new Date().toISOString(),
    };

    this.suppliers[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async updateSupplierStatus(
    dealerId: string,
    supplierId: string,
    status: BunkOSStatus
  ): Promise<FuelSupplier> {
    await this.delay(150);

    const index = this.suppliers.findIndex((s) => s.dealerId === dealerId && s.id === supplierId);
    if (index === -1) {
      throw new Error(`Supplier with ID "${supplierId}" not found.`);
    }

    const current = this.suppliers[index];
    const updated: FuelSupplier = {
      ...current,
      status,
      updatedAt: new Date().toISOString(),
    };

    this.suppliers[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  }

  async getSupplierSummary(dealerId: string): Promise<SupplierSummaryMetrics> {
    await this.delay(50);
    const dealerSuppliers = this.suppliers.filter((s) => s.dealerId === dealerId);
    const totalSuppliers = dealerSuppliers.length;
    const activeSuppliers = dealerSuppliers.filter((s) => s.status === "Active").length;
    const inactiveSuppliers = dealerSuppliers.filter((s) => s.status === "Inactive").length;

    const uniqueCities = new Set(dealerSuppliers.map((s) => s.city));
    const locationsCoveredCount = uniqueCities.size;

    return {
      totalSuppliers,
      activeSuppliers,
      inactiveSuppliers,
      locationsCoveredCount,
    };
  }

  async getAvailableCities(dealerId: string): Promise<string[]> {
    await this.delay(50);
    const dealerSuppliers = this.suppliers.filter((s) => s.dealerId === dealerId);
    const cities = Array.from(new Set(dealerSuppliers.map((s) => s.city))).sort();
    return cities;
  }
}

export const supplierService: ISupplierService = new MockSupplierService();
