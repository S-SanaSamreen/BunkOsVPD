import { PaymentReconciliation, PaymentBreakdownItem, SalesFormData, SalesFilter, SalesSummaryMetrics, SaleRecord } from "@/types/sales";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export interface ISalesService {
  getSales(filter?: SalesFilter): Promise<SaleRecord[]>;
  getSaleById(id: string): Promise<SaleRecord | null>;
  getShiftSales(shiftId: string): Promise<SaleRecord[]>;
  getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]>;
  getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null>;
  saveSalesAndPayment(data: SalesFormData, recordedBy: string): Promise<PaymentReconciliation>;
  submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  beginReconciliation(shiftId: string): Promise<PaymentReconciliation>;
  reconcileShift(shiftId: string, reconciledBy: string, notes?: string): Promise<PaymentReconciliation>;
  returnReconciliation(shiftId: string, reason: string): Promise<PaymentReconciliation>;
  getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics>;
}

function toReconciliation(row: Record<string, unknown>): PaymentReconciliation {
  return {
    id: row.id as string,
    stationId: (row.station_id ?? row.stationId) as string,
    shiftId: (row.shift_id ?? row.shiftId) as string,
    expectedAmount: Number(row.expected_amount ?? row.expectedAmount),
    recordedAmount: Number(row.recorded_amount ?? row.recordedAmount),
    variance: Number(row.variance),
    paymentBreakdown: ((row.payment_breakdown ?? row.paymentBreakdown) as PaymentBreakdownItem[]) || [],
    salesRecordIds: ((row.sales_record_ids ?? row.salesRecordIds) as string[]) || [],
    status: row.status as PaymentReconciliation["status"],
    recordedBy: (row.recorded_by ?? row.recordedBy) as string,
    reconciledBy: (row.reconciled_by ?? row.reconciledBy) as string | undefined,
    reconciledAt: (row.reconciled_at ?? row.reconciledAt) as string | undefined,
    returnReason: (row.return_reason ?? row.returnReason) as string | undefined,
    notes: row.notes as string | undefined,
    createdAt: (row.created_at ?? row.createdAt) as string,
    updatedAt: (row.updated_at ?? row.updatedAt) as string,
  };
}

async function api(path: string, options?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

class FastAPISalesService implements ISalesService {
  async getSales(): Promise<SaleRecord[]> { return []; }
  async getSaleById(): Promise<SaleRecord | null> { return null; }
  async getShiftSales(): Promise<SaleRecord[]> { return []; }

  async getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") params.set("shiftId", filter.shiftId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    const data = await api(`/reconciliations?${params}`);
    return data.map(toReconciliation);
  }

  async getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null> {
    const data = await api(`/reconciliations/shift/${shiftId}`);
    return data ? toReconciliation(data) : null;
  }

  async saveSalesAndPayment(data: SalesFormData, recordedBy: string): Promise<PaymentReconciliation> {
    const row = await api("/reconciliations/save", { method: "POST", body: JSON.stringify({ ...data, recordedBy }) });
    return toReconciliation(row);
  }

  async submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api(`/reconciliations/shift/${shiftId}/submit`, { method: "PATCH" }));
  }

  async beginReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api(`/reconciliations/shift/${shiftId}/begin`, { method: "PATCH" }));
  }

  async reconcileShift(shiftId: string, reconciledBy: string, notes?: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api(`/reconciliations/shift/${shiftId}/reconcile`, { method: "PATCH", body: JSON.stringify({ reconciledBy, notes }) }));
  }

  async returnReconciliation(shiftId: string, reason: string): Promise<PaymentReconciliation> {
    return toReconciliation(await api(`/reconciliations/shift/${shiftId}/return`, { method: "PATCH", body: JSON.stringify({ reason }) }));
  }

  async getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    return api(`/reconciliations/summary?${params}`);
  }
}

export const salesService: ISalesService = new FastAPISalesService();
