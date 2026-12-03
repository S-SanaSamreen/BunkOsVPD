import {
  PaymentReconciliation,
  SalesFormData,
  SalesFilter,
  SalesSummaryMetrics,
  SaleRecord,
} from "@/types/sales";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface ISalesService {
  getSales(filter?: SalesFilter): Promise<SaleRecord[]>;
  getSaleById(id: string): Promise<SaleRecord | null>;
  getShiftSales(shiftId: string): Promise<SaleRecord[]>;
  getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]>;
  getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null>;
  saveSalesAndPayment(data: SalesFormData, recordedBy: string): Promise<PaymentReconciliation>;
  submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  beginReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  reconcileShift(
    shiftId: string,
    reconciledBy: string,
    notes?: string
  ): Promise<PaymentReconciliation>;
  returnReconciliation(shiftId: string, reason: string): Promise<PaymentReconciliation>;
  getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics>;
}

export class FastAPISalesService implements ISalesService {
  async getSales(filter?: SalesFilter): Promise<SaleRecord[]> {
    let rows = await apiClient.get<SaleRecord[]>(
      `/sales${buildQueryString({
        stationId: filter?.stationId,
        shiftId: filter?.shiftId,
        status: filter?.status,
      })}`
    );
    if (filter?.paymentMethod && filter.paymentMethod !== "ALL") {
      rows = rows.filter((s) => s.paymentMethod === filter.paymentMethod);
    }
    if (filter?.date) {
      rows = rows.filter((s) => s.recordedAt.startsWith(filter.date!));
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      rows = rows.filter(
        (s) =>
          s.shiftId.toLowerCase().includes(q) ||
          s.fuelType.name.toLowerCase().includes(q) ||
          s.paymentMethod.toLowerCase().includes(q)
      );
    }
    return rows;
  }

  async getSaleById(id: string): Promise<SaleRecord | null> {
    try {
      return await apiClient.get<SaleRecord>(`/sales/${id}`);
    } catch {
      return null;
    }
  }

  async getShiftSales(shiftId: string): Promise<SaleRecord[]> {
    return this.getSales({ shiftId });
  }

  async getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]> {
    let rows = await apiClient.get<PaymentReconciliation[]>(
      `/payment-reconciliations${buildQueryString({
        stationId: filter?.stationId,
        shiftId: filter?.shiftId,
        status: filter?.status,
      })}`
    );
    if (filter?.date) {
      rows = rows.filter((r) => r.createdAt.startsWith(filter.date!));
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      rows = rows.filter(
        (r) =>
          r.shiftId.toLowerCase().includes(q) ||
          (r.notes && r.notes.toLowerCase().includes(q)) ||
          (r.returnReason && r.returnReason.toLowerCase().includes(q))
      );
    }
    return rows;
  }

  async getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null> {
    const list = await this.getReconciliations({ shiftId });
    return list[0] ?? null;
  }

  async saveSalesAndPayment(
    data: SalesFormData,
    _recordedBy: string
  ): Promise<PaymentReconciliation> {
    return apiClient.put<PaymentReconciliation>("/payment-reconciliations", data);
  }

  async submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    return apiClient.post<PaymentReconciliation>(
      `/payment-reconciliations/shifts/${shiftId}/submit`
    );
  }

  async beginReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    return apiClient.post<PaymentReconciliation>(
      `/payment-reconciliations/shifts/${shiftId}/begin`
    );
  }

  async reconcileShift(
    shiftId: string,
    _reconciledBy: string,
    notes?: string
  ): Promise<PaymentReconciliation> {
    return apiClient.post<PaymentReconciliation>(
      `/payment-reconciliations/shifts/${shiftId}/reconcile`,
      { notes }
    );
  }

  async returnReconciliation(shiftId: string, reason: string): Promise<PaymentReconciliation> {
    return apiClient.post<PaymentReconciliation>(
      `/payment-reconciliations/shifts/${shiftId}/return`,
      { reason }
    );
  }

  async getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics> {
    return apiClient.get<SalesSummaryMetrics>(
      `/payment-reconciliations/summary${buildQueryString({ stationId: filter?.stationId })}`
    );
  }
}

export const salesService: ISalesService = new FastAPISalesService();
