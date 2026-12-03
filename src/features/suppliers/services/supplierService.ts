import {
  FuelSupplier,
  SupplierFormData,
  SupplierFilter,
  SupplierSummaryMetrics,
} from "@/types/supplier";
import { BunkOSStatus } from "@/types/common";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface ISupplierService {
  getSuppliers(dealerId: string, filter?: SupplierFilter): Promise<FuelSupplier[]>;
  getSupplierById(dealerId: string, supplierId: string): Promise<FuelSupplier | null>;
  createSupplier(dealerId: string, data: SupplierFormData): Promise<FuelSupplier>;
  updateSupplier(dealerId: string, supplierId: string, data: SupplierFormData): Promise<FuelSupplier>;
  updateSupplierStatus(dealerId: string, supplierId: string, status: BunkOSStatus): Promise<FuelSupplier>;
  getSupplierSummary(dealerId: string): Promise<SupplierSummaryMetrics>;
  getAvailableCities(dealerId: string): Promise<string[]>;
}

export class FastAPISupplierService implements ISupplierService {
  async getSuppliers(_dealerId: string, filter?: SupplierFilter): Promise<FuelSupplier[]> {
    return apiClient.get<FuelSupplier[]>(
      `/suppliers${buildQueryString({
        status: filter?.status,
        city: filter?.city,
        search: filter?.search,
      })}`
    );
  }

  async getSupplierById(dealerId: string, supplierId: string): Promise<FuelSupplier | null> {
    const items = await this.getSuppliers(dealerId);
    return items.find((s) => s.id === supplierId) || null;
  }

  async createSupplier(_dealerId: string, data: SupplierFormData): Promise<FuelSupplier> {
    return apiClient.post<FuelSupplier>("/suppliers", data);
  }

  async updateSupplier(
    _dealerId: string,
    supplierId: string,
    data: SupplierFormData
  ): Promise<FuelSupplier> {
    return apiClient.put<FuelSupplier>(`/suppliers/${supplierId}`, data);
  }

  async updateSupplierStatus(
    _dealerId: string,
    supplierId: string,
    status: BunkOSStatus
  ): Promise<FuelSupplier> {
    return apiClient.patch<FuelSupplier>(`/suppliers/${supplierId}/status`, { status });
  }

  async getSupplierSummary(_dealerId: string): Promise<SupplierSummaryMetrics> {
    const res = await apiClient.get<{
      metrics: SupplierSummaryMetrics;
      cities: string[];
    }>("/suppliers/summary");
    return res.metrics;
  }

  async getAvailableCities(_dealerId: string): Promise<string[]> {
    const res = await apiClient.get<{
      metrics: SupplierSummaryMetrics;
      cities: string[];
    }>("/suppliers/summary");
    return res.cities;
  }
}

export const supplierService: ISupplierService = new FastAPISupplierService();
