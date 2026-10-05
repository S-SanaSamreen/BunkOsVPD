import { 
  AuditLog, 
  ReconciliationRecord, 
  AuditFilter, 
  ReconciliationFilter, 
  AuditSummaryMetrics 
} from "@/types/audit";
import { mockAuditLogs, mockReconciliationRecords } from "@/mocks/audits/auditMockData";

export interface IAuditService {
  getAuditLogs(filter?: AuditFilter): Promise<AuditLog[]>;
  getAuditLogById(id: string): Promise<AuditLog | null>;
  getReconciliationRecords(filter?: ReconciliationFilter): Promise<ReconciliationRecord[]>;
  getReconciliationById(id: string): Promise<ReconciliationRecord | null>;
  reviewReconciliation(id: string, userId: string): Promise<ReconciliationRecord>;
  resolveReconciliation(id: string, userId: string, notes: string): Promise<ReconciliationRecord>;
  dismissReconciliation(id: string, userId: string, notes: string): Promise<ReconciliationRecord>;
  getSummaryMetrics(dealerId: string, stationId?: string): Promise<AuditSummaryMetrics>;
}

class MockAuditServiceImpl implements IAuditService {
  private auditLogs: AuditLog[] = [...mockAuditLogs];
  private reconciliations: ReconciliationRecord[] = [...mockReconciliationRecords];

  async getAuditLogs(filter?: AuditFilter): Promise<AuditLog[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    return this.auditLogs.filter(log => {
      if (filter?.stationId && filter.stationId !== "ALL" && log.stationId !== filter.stationId) return false;
      if (filter?.entityType && filter.entityType !== "ALL" && log.entityType !== filter.entityType) return false;
      if (filter?.action && filter.action !== "ALL" && log.action !== filter.action) return false;
      if (filter?.severity && filter.severity !== "ALL" && log.severity !== filter.severity) return false;
      if (filter?.search) {
        const query = filter.search.toLowerCase();
        return log.description.toLowerCase().includes(query) || log.entityId.toLowerCase().includes(query);
      }
      return true;
    });
  }

  async getAuditLogById(id: string): Promise<AuditLog | null> {
    const log = this.auditLogs.find(l => l.id === id);
    return log || null;
  }

  async getReconciliationRecords(filter?: ReconciliationFilter): Promise<ReconciliationRecord[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    return this.reconciliations.filter(rec => {
      if (filter?.stationId && filter.stationId !== "ALL" && rec.stationId !== filter.stationId) return false;
      if (filter?.status && filter.status !== "ALL" && rec.status !== filter.status) return false;
      if (filter?.reconciliationType && filter.reconciliationType !== "ALL" && rec.reconciliationType !== filter.reconciliationType) return false;
      if (filter?.severity && filter.severity !== "ALL" && rec.severity !== filter.severity) return false;
      if (filter?.search) {
        const query = filter.search.toLowerCase();
        return rec.referenceId.toLowerCase().includes(query) || (rec.shiftId?.toLowerCase().includes(query) ?? false);
      }
      return true;
    });
  }

  async getReconciliationById(id: string): Promise<ReconciliationRecord | null> {
    const rec = this.reconciliations.find(r => r.id === id);
    return rec || null;
  }

  async reviewReconciliation(id: string, userId: string): Promise<ReconciliationRecord> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const idx = this.reconciliations.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Reconciliation not found");
    if (this.reconciliations[idx].status !== "OPEN") throw new Error("Can only review OPEN reconciliations");
    
    const now = new Date().toISOString();
    this.reconciliations[idx] = {
      ...this.reconciliations[idx],
      status: "UNDER_REVIEW",
      reviewedBy: userId,
      reviewedAt: now,
      updatedAt: now,
    };
    return this.reconciliations[idx];
  }

  async resolveReconciliation(id: string, userId: string, notes: string): Promise<ReconciliationRecord> {
    await new Promise(resolve => setTimeout(resolve, 400));
    const idx = this.reconciliations.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Reconciliation not found");
    if (this.reconciliations[idx].status !== "UNDER_REVIEW") throw new Error("Can only resolve reconciliations UNDER_REVIEW");
    
    const now = new Date().toISOString();
    this.reconciliations[idx] = {
      ...this.reconciliations[idx],
      status: "RESOLVED",
      reviewedBy: userId,
      reviewedAt: now,
      resolutionNotes: notes,
      updatedAt: now,
    };
    
    // Add audit log for resolution
    this.auditLogs.unshift({
      id: `audit-${Date.now()}`,
      dealerId: this.reconciliations[idx].dealerId,
      stationId: this.reconciliations[idx].stationId,
      entityType: "PAYMENT_RECONCILIATION", // Could be dynamically mapped
      entityId: this.reconciliations[idx].referenceId,
      action: "RESOLVED",
      description: `Reconciliation resolved: ${notes}`,
      performedBy: userId,
      performedAt: now,
      severity: "LOW",
    });

    return this.reconciliations[idx];
  }

  async dismissReconciliation(id: string, userId: string, notes: string): Promise<ReconciliationRecord> {
    await new Promise(resolve => setTimeout(resolve, 400));
    const idx = this.reconciliations.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Reconciliation not found");
    if (this.reconciliations[idx].status === "RESOLVED" || this.reconciliations[idx].status === "DISMISSED") {
      throw new Error("Cannot dismiss a resolved or already dismissed reconciliation");
    }
    
    const now = new Date().toISOString();
    this.reconciliations[idx] = {
      ...this.reconciliations[idx],
      status: "DISMISSED",
      reviewedBy: userId,
      reviewedAt: now,
      resolutionNotes: notes,
      updatedAt: now,
    };

    // Add audit log for dismissal
    this.auditLogs.unshift({
      id: `audit-${Date.now()}`,
      dealerId: this.reconciliations[idx].dealerId,
      stationId: this.reconciliations[idx].stationId,
      entityType: "PAYMENT_RECONCILIATION", 
      entityId: this.reconciliations[idx].referenceId,
      action: "REJECTED",
      description: `Reconciliation dismissed: ${notes}`,
      performedBy: userId,
      performedAt: now,
      severity: "LOW",
    });

    return this.reconciliations[idx];
  }

  async getSummaryMetrics(dealerId: string, stationId?: string): Promise<AuditSummaryMetrics> {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    let relevantLogs = this.auditLogs.filter(r => r.dealerId === dealerId);
    let relevantRecons = this.reconciliations.filter(r => r.dealerId === dealerId);
    
    if (stationId && stationId !== "ALL") {
      relevantLogs = relevantLogs.filter(r => r.stationId === stationId);
      relevantRecons = relevantRecons.filter(r => r.stationId === stationId);
    }
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    return {
      totalEvents: relevantLogs.length,
      todayEvents: relevantLogs.filter(l => new Date(l.performedAt) >= today).length,
      openReconciliations: relevantRecons.filter(r => r.status === "OPEN").length,
      underReviewReconciliations: relevantRecons.filter(r => r.status === "UNDER_REVIEW").length,
      resolvedReconciliations: relevantRecons.filter(r => r.status === "RESOLVED" || r.status === "DISMISSED").length,
      highCriticalIssues: relevantRecons.filter(r => (r.severity === "HIGH" || r.severity === "CRITICAL") && (r.status === "OPEN" || r.status === "UNDER_REVIEW")).length,
    };
  }
}

export const MockAuditService = new MockAuditServiceImpl();
