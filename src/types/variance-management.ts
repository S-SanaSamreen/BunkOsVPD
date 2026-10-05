import { AuditSeverity, ReconciliationStatus, ReconciliationType } from "./audit";

export interface VarianceManagementItem {
  id: string;
  stationId: string;
  sourceType: ReconciliationType;
  sourceReferenceId: string;
  shiftId?: string;
  attendantId?: string;
  attendantName?: string;
  expectedValue?: number;
  actualValue?: number;
  variance?: number;
  unit?: string;
  severity: AuditSeverity;
  status: ReconciliationStatus;
  detectedAt: string; // ISO string
  reviewedAt?: string; // ISO string
  resolvedAt?: string; // ISO string
  resolutionNotes?: string;
}

export interface VarianceFilter {
  status?: ReconciliationStatus[];
  sourceType?: ReconciliationType[];
  severity?: AuditSeverity[];
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface VarianceMetrics {
  openVariances: number;
  underReview: number;
  resolved: number;
  criticalHighSeverity: number;
  meterVariances: number;
  inventoryVariances: number;
}
