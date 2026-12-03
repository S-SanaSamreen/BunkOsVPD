import {
  AuditLog,
  ReconciliationRecord,
  AuditFilter,
  ReconciliationFilter,
  AuditSummaryMetrics,
} from "@/types/audit";
import { ApiError, apiFetch } from "@/lib/api/client";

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

class ApiAuditService implements IAuditService {
  async getAuditLogs(filter?: AuditFilter): Promise<AuditLog[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.entityType && filter.entityType !== "ALL") params.set("entityType", filter.entityType);
    if (filter?.action && filter.action !== "ALL") params.set("action", filter.action);
    if (filter?.severity && filter.severity !== "ALL") params.set("severity", filter.severity);
    if (filter?.search) params.set("search", filter.search);
    const qs = params.toString();
    return apiFetch<AuditLog[]>(`/audits/logs${qs ? `?${qs}` : ""}`);
  }

  async getAuditLogById(id: string): Promise<AuditLog | null> {
    try {
      return await apiFetch<AuditLog>(`/audits/logs/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async getReconciliationRecords(filter?: ReconciliationFilter): Promise<ReconciliationRecord[]> {
    const params = new URLSearchParams();
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.reconciliationType && filter.reconciliationType !== "ALL") {
      params.set("reconciliationType", filter.reconciliationType);
    }
    if (filter?.severity && filter.severity !== "ALL") params.set("severity", filter.severity);
    if (filter?.search) params.set("search", filter.search);
    const qs = params.toString();
    return apiFetch<ReconciliationRecord[]>(`/audits/reconciliations${qs ? `?${qs}` : ""}`);
  }

  async getReconciliationById(id: string): Promise<ReconciliationRecord | null> {
    try {
      return await apiFetch<ReconciliationRecord>(`/audits/reconciliations/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async reviewReconciliation(id: string, userId: string): Promise<ReconciliationRecord> {
    return apiFetch<ReconciliationRecord>(
      `/audits/reconciliations/${encodeURIComponent(id)}/review`,
      {
        method: "PATCH",
        body: JSON.stringify({ userId }),
      }
    );
  }

  async resolveReconciliation(
    id: string,
    userId: string,
    notes: string
  ): Promise<ReconciliationRecord> {
    return apiFetch<ReconciliationRecord>(
      `/audits/reconciliations/${encodeURIComponent(id)}/resolve`,
      {
        method: "PATCH",
        body: JSON.stringify({ userId, notes }),
      }
    );
  }

  async dismissReconciliation(
    id: string,
    userId: string,
    notes: string
  ): Promise<ReconciliationRecord> {
    return apiFetch<ReconciliationRecord>(
      `/audits/reconciliations/${encodeURIComponent(id)}/dismiss`,
      {
        method: "PATCH",
        body: JSON.stringify({ userId, notes }),
      }
    );
  }

  async getSummaryMetrics(dealerId: string, stationId?: string): Promise<AuditSummaryMetrics> {
    const params = new URLSearchParams({ dealerId });
    if (stationId) params.set("stationId", stationId);
    return apiFetch<AuditSummaryMetrics>(`/audits/summary?${params.toString()}`);
  }
}

export const MockAuditService = new ApiAuditService();
