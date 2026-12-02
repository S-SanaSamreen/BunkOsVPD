import { PaymentReconciliation, PaymentBreakdownItem, SalesFormData, SalesFilter, SalesSummaryMetrics, SaleRecord } from "@/types/sales";
import { supabase } from "@/lib/supabase";
import { mockPaymentReconciliations } from "@/mocks/sales/salesMockData";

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
    stationId: row.station_id as string,
    shiftId: row.shift_id as string,
    expectedAmount: Number(row.expected_amount),
    recordedAmount: Number(row.recorded_amount),
    variance: Number(row.variance),
    paymentBreakdown: (row.payment_breakdown as PaymentBreakdownItem[]) || [],
    salesRecordIds: (row.sales_record_ids as string[]) || [],
    status: row.status as PaymentReconciliation["status"],
    recordedBy: row.recorded_by as string,
    reconciledBy: row.reconciled_by as string | undefined,
    reconciledAt: row.reconciled_at as string | undefined,
    returnReason: row.return_reason as string | undefined,
    notes: row.notes as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

let seeded = false;
async function ensureSeeded() {
  if (seeded) return;
  const { count } = await supabase.from("payment_reconciliations").select("*", { count: "exact", head: true });
  if ((count ?? 0) === 0) {
    const rows = mockPaymentReconciliations.map((r) => ({
      id: r.id, station_id: r.stationId, shift_id: r.shiftId,
      expected_amount: r.expectedAmount, recorded_amount: r.recordedAmount,
      variance: r.variance, payment_breakdown: r.paymentBreakdown,
      sales_record_ids: r.salesRecordIds, status: r.status,
      recorded_by: r.recordedBy, reconciled_by: r.reconciledBy ?? null,
      reconciled_at: r.reconciledAt ?? null, return_reason: r.returnReason ?? null,
      notes: r.notes ?? null, created_at: r.createdAt, updated_at: r.updatedAt,
    }));
    await supabase.from("payment_reconciliations").insert(rows);
  }
  seeded = true;
}

class SupabaseSalesService implements ISalesService {
  async getSales(): Promise<SaleRecord[]> { return []; }
  async getSaleById(): Promise<SaleRecord | null> { return null; }
  async getShiftSales(): Promise<SaleRecord[]> { return []; }

  async getReconciliations(filter?: SalesFilter): Promise<PaymentReconciliation[]> {
    await ensureSeeded();
    let query = supabase.from("payment_reconciliations").select("*");
    if (filter?.stationId && filter.stationId !== "ALL") query = query.eq("station_id", filter.stationId);
    if (filter?.shiftId && filter.shiftId !== "ALL") query = query.eq("shift_id", filter.shiftId);
    if (filter?.status && filter.status !== "ALL") query = query.eq("status", filter.status);
    const { data, error } = await query.order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(toReconciliation);
  }

  async getReconciliationByShift(shiftId: string): Promise<PaymentReconciliation | null> {
    const { data } = await supabase.from("payment_reconciliations").select("*").eq("shift_id", shiftId).single();
    return data ? toReconciliation(data) : null;
  }

  async saveSalesAndPayment(data: SalesFormData, recordedBy: string): Promise<PaymentReconciliation> {
    const now = new Date().toISOString();
    const recordedTotal = data.cashAmount + data.upiAmount + data.cardAmount + (data.otherAmount || 0);
    const breakdown: PaymentBreakdownItem[] = [
      { method: "CASH", amount: data.cashAmount },
      { method: "UPI", amount: data.upiAmount },
      { method: "CARD", amount: data.cardAmount },
      ...(data.otherAmount ? [{ method: "OTHER" as const, amount: data.otherAmount }] : []),
    ];

    const existing = await this.getReconciliationByShift(data.shiftId);

    if (existing) {
      const updated = { expected_amount: recordedTotal, recorded_amount: recordedTotal, variance: 0, payment_breakdown: breakdown, status: data.status, recorded_by: recordedBy, notes: data.notes ?? existing.notes ?? null, return_reason: data.status === "Submitted" ? null : existing.returnReason ?? null, updated_at: now };
      const { data: row, error } = await supabase.from("payment_reconciliations").update(updated).eq("shift_id", data.shiftId).select().single();
      if (error) throw new Error(error.message);
      return toReconciliation(row);
    } else {
      const newRow = { id: `pr-${Date.now()}`, station_id: data.stationId, shift_id: data.shiftId, expected_amount: recordedTotal, recorded_amount: recordedTotal, variance: 0, payment_breakdown: breakdown, sales_record_ids: [], status: data.status, recorded_by: recordedBy, notes: data.notes ?? null, created_at: now, updated_at: now };
      const { data: row, error } = await supabase.from("payment_reconciliations").insert(newRow).select().single();
      if (error) throw new Error(error.message);
      return toReconciliation(row);
    }
  }

  async submitShiftReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("payment_reconciliations").update({ status: "Submitted", return_reason: null, updated_at: now }).eq("shift_id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toReconciliation(data);
  }

  async beginReconciliation(shiftId: string): Promise<PaymentReconciliation> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("payment_reconciliations").update({ status: "Under Reconciliation", updated_at: now }).eq("shift_id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toReconciliation(data);
  }

  async reconcileShift(shiftId: string, reconciledBy: string, notes?: string): Promise<PaymentReconciliation> {
    const now = new Date().toISOString();
    const existing = await this.getReconciliationByShift(shiftId);
    const updatedNotes = notes ? (existing?.notes ? `${existing.notes} | ${notes}` : notes) : existing?.notes;
    const { data, error } = await supabase.from("payment_reconciliations").update({ status: "Reconciled", reconciled_by: reconciledBy, reconciled_at: now, updated_at: now, notes: updatedNotes ?? null }).eq("shift_id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toReconciliation(data);
  }

  async returnReconciliation(shiftId: string, reason: string): Promise<PaymentReconciliation> {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("payment_reconciliations").update({ status: "Returned", return_reason: reason, updated_at: now }).eq("shift_id", shiftId).select().single();
    if (error) throw new Error(error.message);
    return toReconciliation(data);
  }

  async getSummary(filter?: SalesFilter): Promise<SalesSummaryMetrics> {
    let query = supabase.from("payment_reconciliations").select("status, expected_amount, recorded_amount, variance");
    if (filter?.stationId && filter.stationId !== "ALL") query = query.eq("station_id", filter.stationId);
    const { data } = await query;
    const list = data || [];
    return {
      totalSalesAmount: list.reduce((s, r) => s + Number(r.expected_amount), 0),
      totalCollectedAmount: list.reduce((s, r) => s + Number(r.recorded_amount), 0),
      totalVariance: list.reduce((s, r) => s + Number(r.variance), 0),
      pendingReconciliation: list.filter((r) => r.status === "Submitted" || r.status === "Under Reconciliation").length,
      reconciled: list.filter((r) => r.status === "Reconciled").length,
      returned: list.filter((r) => r.status === "Returned").length,
      varianceCases: list.filter((r) => Math.abs(Number(r.variance)) > 0.01).length,
    };
  }
}

export const salesService: ISalesService = new SupabaseSalesService();
