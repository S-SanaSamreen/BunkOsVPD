import { 
  AttendantVerificationItem, 
  VerificationFilter, 
  VerificationMetrics 
} from "@/types/attendant-verification";

export interface IAttendantVerificationService {
  getVerificationQueue(stationId: string, filters?: VerificationFilter): Promise<AttendantVerificationItem[]>;
  getVerificationItem(id: string): Promise<AttendantVerificationItem | null>;
  verifyItem(id: string, notes?: string): Promise<void>;
  returnItemForCorrection(id: string, reason: string): Promise<void>;
  getMetrics(stationId: string): Promise<VerificationMetrics>;
}

// In a real scenario, this would aggregate from MockShiftService, MockMeterReadingService, etc.
// For the purpose of this orchestration mockup, we return deterministic simulated aggregated data.
class MockAttendantVerificationServiceImpl implements IAttendantVerificationService {
  
  private mockItems: AttendantVerificationItem[] = [
    {
      id: "ver-001",
      stationId: "stn-01",
      shiftId: "sh-03",
      attendantId: "usr-attendant-01",
      attendantName: "Ramesh Kannan",
      type: "SHIFT",
      submittedAt: "2026-09-29T22:05:00Z",
      status: "PENDING_VERIFICATION",
      summary: "Evening Forecourt Shift (14:00 - 22:00)",
      referenceId: "sh-03",
      hasVariance: false,
      availableActions: ["VERIFY", "RETURN"],
    },
    {
      id: "ver-002",
      stationId: "stn-01",
      shiftId: "sh-03",
      attendantId: "usr-attendant-01",
      attendantName: "Ramesh Kannan",
      type: "METER_READING",
      submittedAt: "2026-09-29T22:05:00Z",
      status: "PENDING_VERIFICATION",
      summary: "Closing Readings - Dispenser 01 (4 Nozzles)",
      referenceId: "mr-03-01-cl-01",
      hasVariance: false,
      availableActions: ["VERIFY", "RETURN"],
    },
    {
      id: "ver-003",
      stationId: "stn-01",
      shiftId: "sh-05",
      attendantId: "usr-attendant-01",
      attendantName: "Ramesh Kannan",
      type: "SHIFT",
      submittedAt: "2026-09-29T14:10:00Z",
      status: "VERIFIED",
      summary: "Morning Forecourt Shift (06:00 - 14:00)",
      referenceId: "sh-05",
      hasVariance: false,
      notes: "Verified by Station Manager Rajesh Kumar.",
      availableActions: [],
    },
    {
      id: "ver-004",
      stationId: "stn-01",
      shiftId: "sh-06",
      attendantId: "usr-attendant-01",
      attendantName: "Ramesh Kannan",
      type: "SALES_RECONCILIATION",
      submittedAt: "2026-09-28T14:05:00Z",
      status: "VERIFIED",
      summary: "Payment Reconciliation - ₹4,77,418 (Zero Variance)",
      referenceId: "pr-06",
      hasVariance: false,
      notes: "Cash vault deposit and EDC slips verified.",
      availableActions: [],
    },
    {
      id: "ver-005",
      stationId: "stn-02",
      shiftId: "sh-04",
      attendantId: "usr-op-03",
      attendantName: "Vikram Malhotra",
      type: "METER_READING",
      submittedAt: "2026-09-30T14:00:00Z",
      status: "PENDING_VERIFICATION",
      summary: "Auto-Care Bay Dispenser Readings",
      referenceId: "mr-04-01-cl-01",
      hasVariance: true,
      varianceSummary: "Minor 0.5L variance detected",
      availableActions: ["VERIFY", "RETURN"],
    },
  ];

  async getVerificationQueue(stationId: string, filters?: VerificationFilter): Promise<AttendantVerificationItem[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    let items = this.mockItems.filter(i => i.stationId === stationId);
    
    if (filters) {
      if (filters.status && filters.status.length > 0) {
        items = items.filter(i => filters.status!.includes(i.status));
      }
      if (filters.type && filters.type.length > 0) {
        items = items.filter(i => filters.type!.includes(i.type));
      }
    }
    
    return items;
  }

  async getVerificationItem(id: string): Promise<AttendantVerificationItem | null> {
    await new Promise(resolve => setTimeout(resolve, 200));
    return this.mockItems.find(i => i.id === id) || null;
  }

  async verifyItem(id: string, notes?: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const item = this.mockItems.find(i => i.id === id);
    if (item) {
      item.status = "VERIFIED";
      item.availableActions = [];
      if (notes) item.notes = notes;
    }
  }

  async returnItemForCorrection(id: string, reason: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const item = this.mockItems.find(i => i.id === id);
    if (item) {
      item.status = "RETURNED";
      item.availableActions = [];
      item.notes = reason;
    }
  }

  async getMetrics(stationId: string): Promise<VerificationMetrics> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const stationItems = this.mockItems.filter(i => i.stationId === stationId);
    
    return {
      pendingTotal: stationItems.filter(i => i.status === "PENDING_VERIFICATION").length,
      meterReadings: stationItems.filter(i => i.status === "PENDING_VERIFICATION" && i.type === "METER_READING").length,
      fuelDispensing: stationItems.filter(i => i.status === "PENDING_VERIFICATION" && i.type === "FUEL_DISPENSING").length,
      salesReconciliation: stationItems.filter(i => i.status === "PENDING_VERIFICATION" && i.type === "SALES_RECONCILIATION").length,
      returnedForCorrection: stationItems.filter(i => i.status === "RETURNED").length,
      variances: stationItems.filter(i => i.hasVariance && i.status === "PENDING_VERIFICATION").length
    };
  }
}

export const MockAttendantVerificationService = new MockAttendantVerificationServiceImpl();
