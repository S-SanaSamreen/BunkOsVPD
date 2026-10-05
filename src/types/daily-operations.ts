export interface DailyOperationsSummary {
  stationId: string;
  date: string; // ISO Date YYYY-MM-DD
  activeShifts: number;
  shiftsPendingVerification: number;
  meterReadingsPending: number;
  salesPendingReconciliation: number;
  inventoryAlerts: number;
  deliveryDiscrepancies: number;
  openVariances: number;
  maintenanceIssues: number;
  complianceAlerts: number;
}

export type OperationalTaskCategory = 
  | "SHIFT" 
  | "METER" 
  | "SALES" 
  | "INVENTORY" 
  | "DELIVERY" 
  | "MAINTENANCE" 
  | "COMPLIANCE" 
  | "AUDIT";

export type OperationalTaskSeverity = "INFO" | "WARNING" | "CRITICAL";
export type OperationalTaskStatus = "PENDING" | "RESOLVED";

export interface OperationalTask {
  id: string;
  category: OperationalTaskCategory;
  title: string;
  description: string;
  severity: OperationalTaskSeverity;
  status: OperationalTaskStatus;
  relatedEntityId?: string;
  relatedRoute: string; // e.g. /manager/shifts
  createdAt: string; // ISO string
}

export interface OperationalActivity {
  id: string;
  category: OperationalTaskCategory;
  description: string;
  timestamp: string; // ISO string
  status: "SUCCESS" | "PENDING" | "FAILED";
  relatedEntityId?: string;
  relatedRoute?: string;
}
