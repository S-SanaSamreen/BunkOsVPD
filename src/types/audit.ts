export type AuditSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type AuditEntityType = 
  | "SHIFT"
  | "METER_READING"
  | "FUEL_DISPENSING"
  | "SALE"
  | "PAYMENT_RECONCILIATION"
  | "INVENTORY"
  | "FUEL_RECEIPT"
  | "CREDIT"
  | "COMPLIANCE"
  | "MAINTENANCE"
  | "USER"
  | "STATION";

export type AuditActionType =
  | "CREATED"
  | "UPDATED"
  | "SUBMITTED"
  | "VERIFIED"
  | "RETURNED"
  | "APPROVED"
  | "REJECTED"
  | "RESOLVED"
  | "CLOSED"
  | "STATUS_CHANGED";

export interface AuditLog {
  id: string;
  dealerId: string;
  stationId?: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditActionType;
  description: string;
  performedBy: string; // User ID
  performedAt: string; // ISO String
  metadata?: Record<string, any>;
  severity: AuditSeverity;
}

export type ReconciliationType =
  | "METER_VARIANCE"
  | "SALES_VARIANCE"
  | "PAYMENT_VARIANCE"
  | "INVENTORY_VARIANCE"
  | "FUEL_RECEIPT_VARIANCE";

export type ReconciliationStatus =
  | "OPEN"
  | "UNDER_REVIEW"
  | "RESOLVED"
  | "DISMISSED";

export interface ReconciliationRecord {
  id: string;
  dealerId: string;
  stationId: string;
  reconciliationType: ReconciliationType;
  referenceType: AuditEntityType;
  referenceId: string;
  shiftId?: string;
  
  expectedValue?: number;
  actualValue?: number;
  variance?: number;
  unit?: string;
  
  status: ReconciliationStatus;
  severity: AuditSeverity;
  
  identifiedAt: string; // ISO String
  identifiedBy: string; // User ID (or system)
  
  reviewedBy?: string; // User ID
  reviewedAt?: string; // ISO String
  
  resolutionNotes?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface AuditFilter {
  stationId?: string;
  entityType?: AuditEntityType | "ALL";
  action?: AuditActionType | "ALL";
  severity?: AuditSeverity | "ALL";
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export interface ReconciliationFilter {
  stationId?: string;
  status?: ReconciliationStatus | "ALL";
  reconciliationType?: ReconciliationType | "ALL";
  severity?: AuditSeverity | "ALL";
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}

export interface AuditSummaryMetrics {
  totalEvents: number;
  todayEvents: number;
  openReconciliations: number;
  underReviewReconciliations: number;
  resolvedReconciliations: number;
  highCriticalIssues: number;
}
