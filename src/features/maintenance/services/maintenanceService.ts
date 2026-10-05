import { MaintenanceRecord, MaintenanceFilter, MaintenanceStatus, MaintenancePriority, MaintenanceAssetType, MaintenanceSummaryMetrics } from "@/types/maintenance";
import { mockMaintenanceRecords } from "@/mocks/maintenance/maintenanceMockData";

export interface IMaintenanceService {
  getMaintenanceRecords(filter?: MaintenanceFilter): Promise<MaintenanceRecord[]>;
  getMaintenanceById(id: string): Promise<MaintenanceRecord | null>;
  createMaintenance(data: Partial<MaintenanceRecord>, userId: string, dealerId: string): Promise<MaintenanceRecord>;
  assignMaintenance(id: string, assignedTo: string): Promise<MaintenanceRecord>;
  startMaintenance(id: string): Promise<MaintenanceRecord>;
  completeMaintenance(id: string, notes: string): Promise<MaintenanceRecord>;
  verifyMaintenance(id: string, verifiedBy: string, notes?: string): Promise<MaintenanceRecord>;
  returnToInProgress(id: string, notes: string): Promise<MaintenanceRecord>;
  closeMaintenance(id: string): Promise<MaintenanceRecord>;
  getSummaryMetrics(dealerId: string, stationId?: string): Promise<MaintenanceSummaryMetrics>;
}

class MockMaintenanceServiceImpl implements IMaintenanceService {
  private records: MaintenanceRecord[] = [...mockMaintenanceRecords];

  async getMaintenanceRecords(filter?: MaintenanceFilter): Promise<MaintenanceRecord[]> {
    await new Promise(resolve => setTimeout(resolve, 600)); // Network delay

    return this.records.filter(r => {
      if (filter?.stationId && filter.stationId !== "ALL" && r.stationId !== filter.stationId) return false;
      if (filter?.status && filter.status !== "ALL" && r.status !== filter.status) return false;
      if (filter?.priority && filter.priority !== "ALL" && r.priority !== filter.priority) return false;
      if (filter?.assetType && filter.assetType !== "ALL" && r.assetType !== filter.assetType) return false;
      
      if (filter?.search) {
        const query = filter.search.toLowerCase();
        return r.title.toLowerCase().includes(query) || 
               r.description.toLowerCase().includes(query) ||
               (r.assetName?.toLowerCase().includes(query) ?? false);
      }
      return true;
    });
  }

  async getMaintenanceById(id: string): Promise<MaintenanceRecord | null> {
    const record = this.records.find(r => r.id === id);
    return record || null;
  }

  async createMaintenance(data: Partial<MaintenanceRecord>, userId: string, dealerId: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const now = new Date().toISOString();
    
    const newRecord: MaintenanceRecord = {
      id: `maint-${Date.now()}`,
      dealerId,
      stationId: data.stationId!,
      assetType: data.assetType as MaintenanceAssetType,
      assetId: data.assetId,
      assetName: data.assetName,
      title: data.title!,
      description: data.description!,
      priority: data.priority as MaintenancePriority,
      status: "REPORTED",
      reportedBy: userId,
      reportedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    
    this.records = [newRecord, ...this.records];
    return newRecord;
  }

  async assignMaintenance(id: string, assignedTo: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const idx = this.records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Record not found");
    if (this.records[idx].status !== "REPORTED") throw new Error("Can only assign REPORTED maintenance");
    
    const now = new Date().toISOString();
    this.records[idx] = {
      ...this.records[idx],
      status: "ASSIGNED",
      assignedTo,
      assignedAt: now,
      updatedAt: now,
    };
    return this.records[idx];
  }

  async startMaintenance(id: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 400));
    const idx = this.records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Record not found");
    if (this.records[idx].status !== "ASSIGNED") throw new Error("Can only start ASSIGNED maintenance");
    
    const now = new Date().toISOString();
    this.records[idx] = {
      ...this.records[idx],
      status: "IN_PROGRESS",
      startedAt: now,
      updatedAt: now,
    };
    return this.records[idx];
  }

  async completeMaintenance(id: string, notes: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const idx = this.records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Record not found");
    if (this.records[idx].status !== "IN_PROGRESS") throw new Error("Can only complete IN_PROGRESS maintenance");
    
    const now = new Date().toISOString();
    this.records[idx] = {
      ...this.records[idx],
      status: "COMPLETED",
      completedAt: now,
      completionNotes: notes,
      updatedAt: now,
    };
    return this.records[idx];
  }

  async verifyMaintenance(id: string, verifiedBy: string, notes?: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const idx = this.records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Record not found");
    if (this.records[idx].status !== "COMPLETED") throw new Error("Can only verify COMPLETED maintenance");
    
    const now = new Date().toISOString();
    this.records[idx] = {
      ...this.records[idx],
      status: "VERIFIED",
      verifiedBy,
      verifiedAt: now,
      verificationNotes: notes || this.records[idx].verificationNotes,
      updatedAt: now,
    };
    return this.records[idx];
  }

  async returnToInProgress(id: string, notes: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 500));
    const idx = this.records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Record not found");
    if (this.records[idx].status !== "COMPLETED") throw new Error("Can only return COMPLETED maintenance to IN_PROGRESS");
    
    const now = new Date().toISOString();
    this.records[idx] = {
      ...this.records[idx],
      status: "IN_PROGRESS",
      verificationNotes: notes, // Store the reason for returning
      updatedAt: now,
    };
    return this.records[idx];
  }

  async closeMaintenance(id: string): Promise<MaintenanceRecord> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const idx = this.records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Record not found");
    if (this.records[idx].status !== "VERIFIED") throw new Error("Can only close VERIFIED maintenance");
    
    const now = new Date().toISOString();
    this.records[idx] = {
      ...this.records[idx],
      status: "CLOSED",
      closedAt: now,
      updatedAt: now,
    };
    return this.records[idx];
  }

  async getSummaryMetrics(dealerId: string, stationId?: string): Promise<MaintenanceSummaryMetrics> {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    let relevant = this.records.filter(r => r.dealerId === dealerId);
    if (stationId) {
      relevant = relevant.filter(r => r.stationId === stationId);
    }
    
    return {
      totalOpen: relevant.filter(r => !["CLOSED", "VERIFIED"].includes(r.status)).length,
      reported: relevant.filter(r => r.status === "REPORTED").length,
      inProgress: relevant.filter(r => r.status === "IN_PROGRESS").length,
      pendingVerification: relevant.filter(r => r.status === "COMPLETED").length,
      criticalHigh: relevant.filter(r => (r.priority === "CRITICAL" || r.priority === "HIGH") && !["CLOSED", "VERIFIED"].includes(r.status)).length,
      completed: relevant.filter(r => r.status === "COMPLETED" || r.status === "VERIFIED" || r.status === "CLOSED").length,
    };
  }
}

export const MockMaintenanceService = new MockMaintenanceServiceImpl();
