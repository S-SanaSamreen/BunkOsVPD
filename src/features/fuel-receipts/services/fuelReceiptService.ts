import {
  FuelReceipt,
  FuelReceiptFormData,
  FuelReceiptDiscrepancyData,
  FuelReceiptVerificationData,
  FuelReceiptFilter,
  FuelReceiptSummaryMetrics,
} from "@/types/fuel-receipt";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IFuelReceiptService {
  getReceipts(filter?: FuelReceiptFilter): Promise<FuelReceipt[]>;
  getReceiptById(id: string): Promise<FuelReceipt | null>;
  createReceipt(data: FuelReceiptFormData, receivedBy: string): Promise<FuelReceipt>;
  updateReceipt(id: string, data: Partial<FuelReceiptFormData>): Promise<FuelReceipt>;
  submitReceipt(id: string): Promise<FuelReceipt>;
  recordDiscrepancy(id: string, data: FuelReceiptDiscrepancyData): Promise<FuelReceipt>;
  verifyReceipt(
    id: string,
    data: FuelReceiptVerificationData,
    verifiedBy: string
  ): Promise<FuelReceipt>;
  getSummary(stationId?: string): Promise<FuelReceiptSummaryMetrics>;
}

export class FastAPIFuelReceiptService implements IFuelReceiptService {
  async getReceipts(filter?: FuelReceiptFilter): Promise<FuelReceipt[]> {
    let result = await apiClient.get<FuelReceipt[]>(
      `/fuel-receipts${buildQueryString({
        stationId: filter?.stationId,
        status: filter?.status,
        search: filter?.search,
      })}`
    );
    if (filter?.supplierId && filter.supplierId !== "ALL") {
      result = result.filter((r) => r.supplierId === filter.supplierId);
    }
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((r) => r.fuelType.id === filter.fuelTypeId);
    }
    if (filter?.dateFrom) {
      const from = new Date(filter.dateFrom).getTime();
      result = result.filter((r) => new Date(r.deliveryDate).getTime() >= from);
    }
    if (filter?.dateTo) {
      const to = new Date(filter.dateTo).getTime();
      result = result.filter((r) => new Date(r.deliveryDate).getTime() <= to);
    }
    return result;
  }

  async getReceiptById(id: string): Promise<FuelReceipt | null> {
    try {
      return await apiClient.get<FuelReceipt>(`/fuel-receipts/${id}`);
    } catch {
      return null;
    }
  }

  async createReceipt(data: FuelReceiptFormData, _receivedBy: string): Promise<FuelReceipt> {
    return apiClient.post<FuelReceipt>("/fuel-receipts", data);
  }

  async updateReceipt(id: string, data: Partial<FuelReceiptFormData>): Promise<FuelReceipt> {
    return apiClient.patch<FuelReceipt>(`/fuel-receipts/${id}`, data);
  }

  async submitReceipt(id: string): Promise<FuelReceipt> {
    return apiClient.post<FuelReceipt>(`/fuel-receipts/${id}/submit`);
  }

  async recordDiscrepancy(
    id: string,
    data: FuelReceiptDiscrepancyData
  ): Promise<FuelReceipt> {
    return apiClient.post<FuelReceipt>(`/fuel-receipts/${id}/discrepancy`, data);
  }

  async verifyReceipt(
    id: string,
    data: FuelReceiptVerificationData,
    _verifiedBy: string
  ): Promise<FuelReceipt> {
    return apiClient.post<FuelReceipt>(`/fuel-receipts/${id}/verify`, data);
  }

  async getSummary(stationId?: string): Promise<FuelReceiptSummaryMetrics> {
    return apiClient.get<FuelReceiptSummaryMetrics>(
      `/fuel-receipts/summary${buildQueryString({ stationId })}`
    );
  }
}

export const fuelReceiptService: IFuelReceiptService = new FastAPIFuelReceiptService();
