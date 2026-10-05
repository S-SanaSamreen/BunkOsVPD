import {
  SaleRecord,
  PaymentReconciliation,
  PaymentBreakdownItem,
  SalesFormData,
  SalesFilter,
  SalesSummaryMetrics,
} from "@/types/sales";
import {
  mockSaleRecords,
  mockPaymentReconciliations,
} from "@/mocks/sales/salesMockData";

/**
 * Service contract for Sales & Payment Reconciliation Operations (Module 13).
 * Decoupled from FastAPI backend endpoints.
 */
export interface ISalesService {
  getSales(filter?: SalesFilter): Promise<SaleRecord[]>;
  getSaleById(id: string): Promise<SaleRecord | null>;
  getShiftSales(shiftId: string): Promise<SaleRecord[]>;
  getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]>;
  getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null>;
  saveSalesAndPayment(
    data: SalesFormData,
    recordedBy: string
  ): Promise<PaymentReconciliation>;
  submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  beginReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  reconcileShift(
    shiftId: string,
    reconciledBy: string,
    notes?: string
  ): Promise<PaymentReconciliation>;
  returnReconciliation(
    shiftId: string,
    reason: string
  ): Promise<PaymentReconciliation>;
  getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics>;
}

/**
 * In-memory Mock implementation of ISalesService.
 */
export class MockSalesService implements ISalesService {
  private sales: SaleRecord[] = JSON.parse(JSON.stringify(mockSaleRecords));
  private reconciliations: PaymentReconciliation[] = JSON.parse(
    JSON.stringify(mockPaymentReconciliations)
  );

  private delay(ms: number = 150): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getSales(filter?: SalesFilter): Promise<SaleRecord[]> {
    await this.delay();
    let result = [...this.sales];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((s) => s.stationId === filter.stationId);
    }

    if (filter?.shiftId && filter.shiftId !== "ALL") {
      result = result.filter((s) => s.shiftId === filter.shiftId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((s) => s.status === filter.status);
    }

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((s) => s.fuelType.id === filter.fuelTypeId);
    }

    if (filter?.paymentMethod && filter.paymentMethod !== "ALL") {
      result = result.filter((s) => s.paymentMethod === filter.paymentMethod);
    }

    if (filter?.date && filter.date.trim()) {
      result = result.filter((s) => s.recordedAt.startsWith(filter.date!));
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.shiftId.toLowerCase().includes(q) ||
          s.fuelType.name.toLowerCase().includes(q) ||
          s.paymentMethod.toLowerCase().includes(q) ||
          s.notes?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
    return JSON.parse(JSON.stringify(result));
  }

  async getSaleById(id: string): Promise<SaleRecord | null> {
    await this.delay(100);
    const item = this.sales.find((s) => s.id === id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async getShiftSales(shiftId: string): Promise<SaleRecord[]> {
    await this.delay(100);
    const items = this.sales.filter((s) => s.shiftId === shiftId);
    return JSON.parse(JSON.stringify(items));
  }

  async getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]> {
    await this.delay();
    let result = [...this.reconciliations];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((r) => r.stationId === filter.stationId);
    }

    if (filter?.shiftId && filter.shiftId !== "ALL") {
      result = result.filter((r) => r.shiftId === filter.shiftId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((r) => r.status === filter.status);
    }

    if (filter?.date && filter.date.trim()) {
      result = result.filter((r) => r.createdAt.startsWith(filter.date!));
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.shiftId.toLowerCase().includes(q) ||
          r.returnReason?.toLowerCase().includes(q) ||
          r.notes?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return JSON.parse(JSON.stringify(result));
  }

  async getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null> {
    await this.delay(100);
    const item = this.reconciliations.find((r) => r.shiftId === shiftId);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }

  async saveSalesAndPayment(
    data: SalesFormData,
    recordedBy: string
  ): Promise<PaymentReconciliation> {
    await this.delay(200);

    if (!data.stationId || !data.shiftId) {
      throw new Error("Station and shift selections are required.");
    }

    if (data.cashAmount < 0 || data.upiAmount < 0 || data.cardAmount < 0) {
      throw new Error("Payment amounts cannot be negative.");
    }

    const recordedTotal =
      data.cashAmount + data.upiAmount + data.cardAmount + (data.otherAmount || 0);

    // Calculate expected sales from sales records for this shift
    const shiftSales = this.sales.filter((s) => s.shiftId === data.shiftId);
    const expected = shiftSales.reduce((sum, s) => sum + s.amount, 0) || recordedTotal;

    const variance = recordedTotal - expected;
    const now = new Date().toISOString();

    const existingIndex = this.reconciliations.findIndex(
      (r) => r.shiftId === data.shiftId
    );

    const breakdown: PaymentBreakdownItem[] = [
      { method: "CASH", amount: data.cashAmount },
      { method: "UPI", amount: data.upiAmount },
      { method: "CARD", amount: data.cardAmount },
    ];
    if (data.otherAmount && data.otherAmount > 0) {
      breakdown.push({ method: "OTHER", amount: data.otherAmount });
    }

    if (existingIndex !== -1) {
      const current = this.reconciliations[existingIndex];
      if (current.status === "Reconciled") {
        throw new Error("Cannot modify an already reconciled shift.");
      }

      const updated: PaymentReconciliation = {
        ...current,
        expectedAmount: expected,
        recordedAmount: recordedTotal,
        variance,
        paymentBreakdown: breakdown,
        status: data.status,
        recordedBy,
        notes: data.notes || current.notes,
        returnReason: data.status === "Submitted" ? undefined : current.returnReason,
        updatedAt: now,
      };

      this.reconciliations[existingIndex] = updated;
      return JSON.parse(JSON.stringify(updated));
    } else {
      const newReconciliation: PaymentReconciliation = {
        id: `pr-${String(Date.now()).slice(-5)}`,
        stationId: data.stationId,
        shiftId: data.shiftId,
        expectedAmount: expected,
        recordedAmount: recordedTotal,
        variance,
        paymentBreakdown: breakdown,
        salesRecordIds: shiftSales.map((s) => s.id),
        status: data.status,
        recordedBy,
        notes: data.notes,
        createdAt: now,
        updatedAt: now,
      };

      this.reconciliations.unshift(newReconciliation);
      return JSON.parse(JSON.stringify(newReconciliation));
    }
  }

  async submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    await this.delay(150);
    const item = this.reconciliations.find((r) => r.shiftId === shiftId);

    if (!item) {
      throw new Error("No reconciliation record found for this shift.");
    }

    const now = new Date().toISOString();
    item.status = "Submitted";
    item.returnReason = undefined;
    item.updatedAt = now;

    return JSON.parse(JSON.stringify(item));
  }

  async beginReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    await this.delay(150);
    const item = this.reconciliations.find((r) => r.shiftId === shiftId);

    if (!item) {
      throw new Error("No reconciliation found for shift.");
    }

    const now = new Date().toISOString();
    if (item.status === "Submitted") {
      item.status = "Under Reconciliation";
      item.updatedAt = now;
    }

    return JSON.parse(JSON.stringify(item));
  }

  async reconcileShift(
    shiftId: string,
    reconciledBy: string,
    notes?: string
  ): Promise<PaymentReconciliation> {
    await this.delay(150);
    const item = this.reconciliations.find((r) => r.shiftId === shiftId);

    if (!item) {
      throw new Error("No reconciliation record found for shift.");
    }

    const now = new Date().toISOString();
    item.status = "Reconciled";
    item.reconciledBy = reconciledBy;
    item.reconciledAt = now;
    item.updatedAt = now;
    if (notes) {
      item.notes = item.notes ? `${item.notes} | ${notes}` : notes;
    }

    // Also mark related shift sales as Reconciled
    this.sales.forEach((s) => {
      if (s.shiftId === shiftId) {
        s.status = "Reconciled";
        s.updatedAt = now;
      }
    });

    return JSON.parse(JSON.stringify(item));
  }

  async returnReconciliation(
    shiftId: string,
    reason: string
  ): Promise<PaymentReconciliation> {
    await this.delay(150);

    if (!reason || !reason.trim()) {
      throw new Error("A reason is required when returning reconciliation for correction.");
    }

    const item = this.reconciliations.find((r) => r.shiftId === shiftId);

    if (!item) {
      throw new Error("No reconciliation record found for shift.");
    }

    const now = new Date().toISOString();
    item.status = "Returned";
    item.returnReason = reason.trim();
    item.updatedAt = now;

    // Also mark related sales as Returned
    this.sales.forEach((s) => {
      if (s.shiftId === shiftId) {
        s.status = "Returned";
        s.updatedAt = now;
      }
    });

    return JSON.parse(JSON.stringify(item));
  }

  async getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics> {
    await this.delay(50);
    let list = [...this.reconciliations];

    if (filter?.stationId && filter.stationId !== "ALL") {
      list = list.filter((r) => r.stationId === filter.stationId);
    }

    const totalSalesAmount = list.reduce((sum, r) => sum + r.expectedAmount, 0);
    const totalCollectedAmount = list.reduce((sum, r) => sum + r.recordedAmount, 0);
    const totalVariance = list.reduce((sum, r) => sum + r.variance, 0);

    const pendingReconciliation = list.filter(
      (r) => r.status === "Submitted" || r.status === "Under Reconciliation"
    ).length;
    const reconciled = list.filter((r) => r.status === "Reconciled").length;
    const returned = list.filter((r) => r.status === "Returned").length;
    const varianceCases = list.filter((r) => Math.abs(r.variance) > 0.01).length;

    return {
      totalSalesAmount,
      totalCollectedAmount,
      totalVariance,
      pendingReconciliation,
      reconciled,
      returned,
      varianceCases,
    };
  }
}

export const salesService: ISalesService = new MockSalesService();
