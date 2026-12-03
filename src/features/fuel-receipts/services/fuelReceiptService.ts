import {
  FuelReceipt,
  FuelReceiptFormData,
  FuelReceiptDiscrepancyData,
  FuelReceiptVerificationData,
  FuelReceiptFilter,
  FuelReceiptSummaryMetrics,
} from "@/types/fuel-receipt";
import { ApiError, apiFetch } from "@/lib/api/client";

/**
 * Service contract for Fuel Receipt / Tanker Delivery Operations (Module 15).
 */
export interface IFuelReceiptService {
  getReceipts(filter?: FuelReceiptFilter): Promise<FuelReceipt[]>;
  getReceiptById(id: string): Promise<FuelReceipt | null>;
  createReceipt(data: FuelReceiptFormData, receivedBy: string): Promise<FuelReceipt>;
  updateReceipt(id: string, data: Partial<FuelReceiptFormData>): Promise<FuelReceipt>;
  submitReceipt(id: string): Promise<FuelReceipt>;
  recordDiscrepancy(id: string, data: FuelReceiptDiscrepancyData): Promise<FuelReceipt>;
  verifyReceipt(id: string, data: FuelReceiptVerificationData, verifiedBy: string): Promise<FuelReceipt>;
  getSummary(stationId?: string): Promise<FuelReceiptSummaryMetrics>;
}

export class ApiFuelReceiptService implements IFuelReceiptService {
  async getReceipts(filter?: FuelReceiptFilter): Promise<FuelReceipt[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.supplierId && filter.supplierId !== "ALL") params.set("supplierId", filter.supplierId);
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") params.set("fuelTypeId", filter.fuelTypeId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.dateFrom) params.set("dateFrom", filter.dateFrom);
    if (filter?.dateTo) params.set("dateTo", filter.dateTo);
    if (filter?.search && filter.search.trim()) params.set("search", filter.search.trim());
    const qs = params.toString();
    return apiFetch<FuelReceipt[]>(`/fuel-receipts${qs ? `?${qs}` : ""}`);
  }

  async getReceiptById(id: string): Promise<FuelReceipt | null> {
    try {
      return await apiFetch<FuelReceipt>(`/fuel-receipts/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async createReceipt(
    data: FuelReceiptFormData,
    receivedBy: string
  ): Promise<FuelReceipt> {
    return apiFetch<FuelReceipt>("/fuel-receipts", {
      method: "POST",
      body: JSON.stringify({ ...data, receivedBy }),
    });
  }

  async updateReceipt(
    id: string,
    data: Partial<FuelReceiptFormData>
  ): Promise<FuelReceipt> {
    return apiFetch<FuelReceipt>(`/fuel-receipts/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async submitReceipt(id: string): Promise<FuelReceipt> {
    return apiFetch<FuelReceipt>(`/fuel-receipts/${encodeURIComponent(id)}/submit`, {
      method: "PATCH",
    });
  }

  async recordDiscrepancy(
    id: string,
    data: FuelReceiptDiscrepancyData
  ): Promise<FuelReceipt> {
    return apiFetch<FuelReceipt>(`/fuel-receipts/${encodeURIComponent(id)}/discrepancy`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async verifyReceipt(
    id: string,
    data: FuelReceiptVerificationData,
    verifiedBy: string
  ): Promise<FuelReceipt> {
    return apiFetch<FuelReceipt>(`/fuel-receipts/${encodeURIComponent(id)}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ ...data, verifiedBy }),
    });
  }

  async getSummary(stationId?: string): Promise<FuelReceiptSummaryMetrics> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    return apiFetch<FuelReceiptSummaryMetrics>(`/fuel-receipts/summary${qs ? `?${qs}` : ""}`);
  }
}

export { ApiFuelReceiptService as MockFuelReceiptService };
export const fuelReceiptService = new ApiFuelReceiptService();
