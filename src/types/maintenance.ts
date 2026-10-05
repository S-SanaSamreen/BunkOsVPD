export type MaintenancePriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type MaintenanceStatus = "REPORTED" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "VERIFIED" | "CLOSED";
export type MaintenanceAssetType = "DISPENSER" | "NOZZLE" | "TANK" | "OTHER";

export interface MaintenanceRecord {
  id: string;
  dealerId: string;
  stationId: string;
  
  assetType: MaintenanceAssetType;
  assetId?: string; // ID of the dispenser, nozzle, or tank
  assetName?: string; // Display name resolving the asset ID

  title: string;
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  
  reportedBy: string; // User ID
  reportedAt: string; // ISO date
  
  assignedTo?: string; // User ID
  assignedAt?: string; // ISO date
  
  startedAt?: string; // ISO date
  completedAt?: string; // ISO date
  
  verifiedBy?: string; // User ID
  verifiedAt?: string; // ISO date
  
  closedAt?: string; // ISO date
  
  completionNotes?: string;
  verificationNotes?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceFilter {
  stationId?: string;
  status?: MaintenanceStatus | "ALL";
  priority?: MaintenancePriority | "ALL";
  assetType?: MaintenanceAssetType | "ALL";
  search?: string;
}

export type MaintenanceSortField = "reportedAt" | "priority" | "status" | "title";
export type MaintenanceSortDirection = "asc" | "desc";

export interface MaintenanceSummaryMetrics {
  totalOpen: number;
  reported: number;
  inProgress: number;
  pendingVerification: number;
  criticalHigh: number;
  completed: number;
}
