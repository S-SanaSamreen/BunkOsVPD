import {
  FuelSupplier,
  SupplierFormData,
  SupplierFilter,
  SupplierSummaryMetrics,
} from "@/types/supplier";
import { BunkOSStatus } from "@/types/common";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for Fuel Supplier / Tanker Vendor configuration operations.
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

export class ApiSupplierService implements ISupplierService {
  async getSuppliers(dealerId: string, filter?: SupplierFilter): Promise<FuelSupplier[]> {
    const params = new URLSearchParams({ dealerId });
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.city && filter.city !== "ALL") params.set("city", filter.city);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    return apiFetch<FuelSupplier[]>(`/suppliers?${params.toString()}`);
  }

  async getSupplierById(dealerId: string, supplierId: string): Promise<FuelSupplier | null> {
    try {
      const params = new URLSearchParams({ dealerId });
      return await apiFetch<FuelSupplier>(
        `/suppliers/${encodeURIComponent(supplierId)}?${params.toString()}`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async createSupplier(dealerId: string, data: SupplierFormData): Promise<FuelSupplier> {
    return apiFetch<FuelSupplier>("/suppliers", {
      method: "POST",
      body: JSON.stringify({ ...data, dealerId }),
    });
  }

  async updateSupplier(
    dealerId: string,
    supplierId: string,
    data: SupplierFormData
  ): Promise<FuelSupplier> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<FuelSupplier>(
      `/suppliers/${encodeURIComponent(supplierId)}?${params.toString()}`,
      {
        method: "PUT",
        body: JSON.stringify({ ...data, dealerId }),
      }
    );
  }

  async updateSupplierStatus(
    dealerId: string,
    supplierId: string,
    status: BunkOSStatus
  ): Promise<FuelSupplier> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<FuelSupplier>(
      `/suppliers/${encodeURIComponent(supplierId)}/status?${params.toString()}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  }

  async getSupplierSummary(dealerId: string): Promise<SupplierSummaryMetrics> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<SupplierSummaryMetrics>(`/suppliers/summary?${params.toString()}`);
  }

  async getAvailableCities(dealerId: string): Promise<string[]> {
    const params = new URLSearchParams({ dealerId });
    return apiFetch<string[]>(`/suppliers/cities?${params.toString()}`);
  }
}

export { ApiSupplierService as MockSupplierService };
export const supplierService: ISupplierService = new ApiSupplierService();
