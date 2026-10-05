export type ReportCategory = 
  | "SALES"
  | "PAYMENT_RECONCILIATION"
  | "FUEL_DISPENSING"
  | "METER_READING"
  | "FUEL_INVENTORY"
  | "FUEL_RECEIPT"
  | "SHIFT"
  | "CREDIT"
  | "MAINTENANCE"
  | "AUDIT";

export interface ReportFilter {
  stationId?: string;
  dateFrom?: string;
  dateTo?: string;
  fuelType?: string;
  dispenserId?: string;
  nozzleId?: string;
  shiftId?: string;
  attendantId?: string;
  paymentMethod?: string;
}

export interface ReportSummaryMetric {
  id: string;
  label: string;
  value: string | number;
  isCurrency?: boolean;
}

export interface ReportDataset {
  columns: { key: string; label: string; isNumeric?: boolean }[];
  rows: Record<string, any>[];
  metrics: ReportSummaryMetric[];
}
