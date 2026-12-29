import { useState, useEffect, useCallback } from "react";
import { 
  AuditLog, 
  ReconciliationRecord, 
  AuditFilter, 
  ReconciliationFilter, 
  AuditSummaryMetrics 
} from "@/types/audit";
import { MockAuditService } from "../services/auditService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { useStations } from "@/features/stations/hooks/useStations";
import { useUsers } from "@/features/users/hooks/useUsers";

export function useAudits() {
  const { user, role } = useAuth();
  const { currentStation } = useShell();
  const { stations } = useStations();
  const { users } = useUsers(); 
  
  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const defaultStationId = isDealer ? (currentStation?.id || "ALL") : (user?.stationId || "");

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [reconciliations, setReconciliations] = useState<ReconciliationRecord[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AuditSummaryMetrics | null>(null);

  const [auditFilter, setAuditFilter] = useState<AuditFilter>({
    stationId: defaultStationId,
    entityType: "ALL",
    action: "ALL",
    severity: "ALL",
    search: "",
  });

  const [reconFilter, setReconFilter] = useState<ReconciliationFilter>({
    stationId: defaultStationId,
    status: "ALL",
    reconciliationType: "ALL",
    severity: "ALL",
    search: "",
  });

  useEffect(() => {
    if (role === "DEALER_OWNER") {
      const nextStation = currentStation?.id || "ALL";
      setAuditFilter((prev) => ({ ...prev, stationId: nextStation }));
      setReconFilter((prev) => ({ ...prev, stationId: nextStation }));
    }
  }, [role, currentStation?.id]);

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const stationFilterId = isDealer ? (auditFilter.stationId === "ALL" ? undefined : auditFilter.stationId) : user?.stationId;
      
      const logs = await MockAuditService.getAuditLogs({
        ...auditFilter,
        stationId: stationFilterId
      });
      
      const reconStationFilter = isDealer ? (reconFilter.stationId === "ALL" ? undefined : reconFilter.stationId) : user?.stationId;
      
      const recons = await MockAuditService.getReconciliationRecords({
        ...reconFilter,
        stationId: reconStationFilter
      });
      
      const metrics = await MockAuditService.getSummaryMetrics(user.id, stationFilterId);
      
      // Sort logic
      logs.sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime());
      recons.sort((a, b) => {
        // Sort by status primarily (Open -> Review -> Resolved) then by date
        const sOrder = { OPEN: 1, UNDER_REVIEW: 2, RESOLVED: 3, DISMISSED: 4 };
        const statusA = sOrder[a.status as keyof typeof sOrder] || 0;
        const statusB = sOrder[b.status as keyof typeof sOrder] || 0;
        
        if (statusA !== statusB) return statusA - statusB;
        return new Date(b.identifiedAt).getTime() - new Date(a.identifiedAt).getTime();
      });

      setAuditLogs(logs);
      setReconciliations(recons);
      setSummary(metrics);
    } catch (err) {
      setError("Failed to load audit data");
    } finally {
      setLoading(false);
    }
  }, [user, auditFilter, reconFilter, isDealer]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update data when filters change without full refresh loop if preferred, 
  // but for simplicity we can just call loadData on filter change in a separate effect.
  useEffect(() => {
    loadData();
  }, [auditFilter, reconFilter, loadData]);

  const handleAuditFilter = (newFilter: Partial<AuditFilter>) => {
    setAuditFilter(prev => ({ ...prev, ...newFilter }));
  };

  const handleReconFilter = (newFilter: Partial<ReconciliationFilter>) => {
    setReconFilter(prev => ({ ...prev, ...newFilter }));
  };

  // Mutations
  const reviewReconciliation = async (id: string) => {
    if (!user) throw new Error("Unauthorized");
    const record = await MockAuditService.reviewReconciliation(id, user.id);
    await loadData();
    return record;
  };

  const resolveReconciliation = async (id: string, notes: string) => {
    if (!user) throw new Error("Unauthorized");
    const record = await MockAuditService.resolveReconciliation(id, user.id, notes);
    await loadData();
    return record;
  };

  const dismissReconciliation = async (id: string, notes: string) => {
    if (!user) throw new Error("Unauthorized");
    const record = await MockAuditService.dismissReconciliation(id, user.id, notes);
    await loadData();
    return record;
  };

  return {
    auditLogs,
    reconciliations,
    summary,
    loading,
    error,
    auditFilter,
    reconFilter,
    stations,
    users,
    isDealer,
    handleAuditFilter,
    handleReconFilter,
    reviewReconciliation,
    resolveReconciliation,
    dismissReconciliation,
    refresh: loadData
  };
}
