export type AttendantVerificationType = 
  | "SHIFT" 
  | "METER_READING" 
  | "FUEL_DISPENSING" 
  | "SALES_RECONCILIATION";

export type AttendantVerificationStatus = 
  | "PENDING_VERIFICATION" 
  | "VERIFIED" 
  | "RETURNED";

export interface AttendantVerificationItem {
  id: string;
  stationId: string;
  shiftId: string;
  attendantId: string;
  attendantName: string;
  type: AttendantVerificationType;
  submittedAt: string; // ISO string
  status: AttendantVerificationStatus;
  summary: string;
  referenceId: string; // ID of the underlying record (e.g. shiftId, meterReadingId)
  hasVariance: boolean;
  varianceSummary?: string;
  notes?: string;
  availableActions: ("VERIFY" | "RETURN")[];
}

export interface VerificationFilter {
  status?: AttendantVerificationStatus[];
  type?: AttendantVerificationType[];
  attendantId?: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface VerificationMetrics {
  pendingTotal: number;
  meterReadings: number;
  fuelDispensing: number;
  salesReconciliation: number;
  returnedForCorrection: number;
  variances: number;
}
