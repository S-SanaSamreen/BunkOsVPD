import {
  AuditLog,
  ReconciliationRecord,
  AuditFilter,
  ReconciliationFilter,
  AuditSummaryMetrics,
} from "@/types/audit";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IAuditService {
  getAuditLogs(filter?: AuditFilter): Promise<AuditLog[]>;
  getAuditLogById(id: string): Promise<AuditLog | null>;
  getReconciliationRecords(filter?: ReconciliationFilter): Promise<ReconciliationRecord[]>;
  getReconciliationById(id: string): Promise<ReconciliationRecord | null>;
  reviewReconciliation(id: string, userId: string): Promise<ReconciliationRecord>;
  resolveReconciliation(
    id: string,
    userId: string,
    notes: string
  ): Promise<ReconciliationRecord>;
  dismissReconciliation(
    id: string,
    userId: string,
    notes: string
  ): Promise<ReconciliationRecord>;
  getSummaryMetrics(dealerId: string, stationId?: string): Promise<AuditSummaryMetrics>;
}

class FastAPIAuditService implements IAuditService {
  async getAuditLogs(filter?: AuditFilter): Promise<AuditLog[]> {
    return apiClient.get<AuditLog[]>(
      `/audits/logs${buildQueryString({
        stationId: filter?.stationId,
        entityType: filter?.entityType,
        action: filter?.action,
        severity: filter?.severity,
        search: filter?.search,
      })}`
    );
  }

  async getAuditLogById(id: string): Promise<AuditLog | null> {
    try {
      return await apiClient.get<AuditLog>(`/audits/logs/${id}`);
    } catch {
      return null;
    }
  }

  async getReconciliationRecords(
    filter?: ReconciliationFilter
  ): Promise<ReconciliationRecord[]> {
    return apiClient.get<ReconciliationRecord[]>(
      `/audits/reconciliations${buildQueryString({
        stationId: filter?.stationId,
        status: filter?.status,
        reconciliationType: filter?.reconciliationType,
        severity: filter?.severity,
      })}`
    );
  }

  async getReconciliationById(id: string): Promise<ReconciliationRecord | null> {
    try {
      return await apiClient.get<ReconciliationRecord>(`/audits/reconciliations/${id}`);
    } catch {
      return null;
    }
  }

  async reviewReconciliation(id: string, _userId: string): Promise<ReconciliationRecord> {
    return apiClient.post<ReconciliationRecord>(`/audits/reconciliations/${id}/review`);
  }

  async resolveReconciliation(
    id: string,
    _userId: string,
    notes: string
  ): Promise<ReconciliationRecord> {
    return apiClient.post<ReconciliationRecord>(`/audits/reconciliations/${id}/resolve`, {
      notes,
    });
  }

  async dismissReconciliation(
    id: string,
    _userId: string,
    notes: string
  ): Promise<ReconciliationRecord> {
    return apiClient.post<ReconciliationRecord>(`/audits/reconciliations/${id}/dismiss`, {
      notes,
    });
  }

  async getSummaryMetrics(
    _dealerId: string,
    stationId?: string
  ): Promise<AuditSummaryMetrics> {
    return apiClient.get<AuditSummaryMetrics>(
      `/audits/summary${buildQueryString({ stationId })}`
    );
  }
}

export const MockAuditService: IAuditService = new FastAPIAuditService();
