import { 
  VarianceManagementItem, 
  VarianceFilter, 
  VarianceMetrics 
} from "@/types/variance-management";
import { ReconciliationStatus } from "@/types/audit";

export interface IVarianceManagementService {
  getVariances(stationId: string, filters?: VarianceFilter): Promise<VarianceManagementItem[]>;
  getVariance(id: string): Promise<VarianceManagementItem | null>;
  startReview(id: string): Promise<void>;
  resolveVariance(id: string, resolutionNotes: string): Promise<void>;
  dismissVariance(id: string, reason: string): Promise<void>;
  getMetrics(stationId: string): Promise<VarianceMetrics>;
}

// In a real scenario, this would aggregate from the Audit/Reconciliation domain service
// For orchestration mockup, we return deterministic simulated data.
class MockVarianceManagementServiceImpl implements IVarianceManagementService {
  
  private mockItems: VarianceManagementItem[] = [
    {
      id: "var-001",
      stationId: "st-001",
      sourceType: "METER_VARIANCE",
      sourceReferenceId: "mr-002",
      shiftId: "sh-001",
      attendantName: "Rajesh Kumar",
      expectedValue: 1000,
      actualValue: 995,
      variance: -5,
      unit: "L",
      severity: "LOW",
      status: "OPEN",
      detectedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: "var-002",
      stationId: "st-001",
      sourceType: "SALES_VARIANCE",
      sourceReferenceId: "sr-005",
      shiftId: "sh-002",
      attendantName: "Suresh",
      expectedValue: 45500,
      actualValue: 45000,
      variance: -500,
      unit: "INR",
      severity: "HIGH",
      status: "UNDER_REVIEW",
      detectedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      reviewedAt: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
    },
    {
      id: "var-003",
      stationId: "st-001",
      sourceType: "INVENTORY_VARIANCE",
      sourceReferenceId: "inv-001",
      expectedValue: 15000,
      actualValue: 14850,
      variance: -150,
      unit: "L",
      severity: "CRITICAL",
      status: "OPEN",
      detectedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    }
  ];

  async getVariances(stationId: string, filters?: VarianceFilter): Promise<VarianceManagementItem[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    let items = this.mockItems.filter(i => i.stationId === stationId);
    
    if (filters) {
      if (filters.status && filters.status.length > 0) {
        items = items.filter(i => filters.status!.includes(i.status));
      }
      if (filters.sourceType && filters.sourceType.length > 0) {
        items = items.filter(i => filters.sourceType!.includes(i.sourceType));
      }
      if (filters.severity && filters.severity.length > 0) {
        items = items.filter(i => filters.severity!.includes(i.severity));
      }
    }
    
    // Sort by detectedAt desc
    return items.sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
  }

  async getVariance(id: string): Promise<VarianceManagementItem | null> {
    await new Promise(resolve => setTimeout(resolve, 200));
    return this.mockItems.find(i => i.id === id) || null;
  }

  async startReview(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const item = this.mockItems.find(i => i.id === id);
    if (item && item.status === "OPEN") {
      item.status = "UNDER_REVIEW";
      item.reviewedAt = new Date().toISOString();
    }
  }

  async resolveVariance(id: string, resolutionNotes: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const item = this.mockItems.find(i => i.id === id);
    if (item) {
      item.status = "RESOLVED";
      item.resolvedAt = new Date().toISOString();
      item.resolutionNotes = resolutionNotes;
    }
  }

  async dismissVariance(id: string, reason: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const item = this.mockItems.find(i => i.id === id);
    if (item) {
      item.status = "DISMISSED";
      item.resolvedAt = new Date().toISOString();
      item.resolutionNotes = reason;
    }
  }

  async getMetrics(stationId: string): Promise<VarianceMetrics> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const stationItems = this.mockItems.filter(i => i.stationId === stationId);
    
    return {
      openVariances: stationItems.filter(i => i.status === "OPEN").length,
      underReview: stationItems.filter(i => i.status === "UNDER_REVIEW").length,
      resolved: stationItems.filter(i => i.status === "RESOLVED").length,
      criticalHighSeverity: stationItems.filter(i => i.severity === "CRITICAL" || i.severity === "HIGH").length,
      meterVariances: stationItems.filter(i => i.sourceType === "METER_VARIANCE").length,
      inventoryVariances: stationItems.filter(i => i.sourceType === "INVENTORY_VARIANCE").length,
    };
  }
}

export const MockVarianceManagementService = new MockVarianceManagementServiceImpl();
