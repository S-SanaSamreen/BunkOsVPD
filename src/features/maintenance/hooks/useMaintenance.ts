import { useState, useEffect, useCallback } from "react";
import { MaintenanceRecord, MaintenanceFilter, MaintenanceSortField, MaintenanceSortDirection, MaintenanceSummaryMetrics } from "@/types/maintenance";
import { MockMaintenanceService } from "../services/maintenanceService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { useStations } from "@/features/stations/hooks/useStations";
import { useUsers } from "@/features/users/hooks/useUsers";

export function useMaintenance() {
  const { user, role } = useAuth();
  const { currentStation } = useShell();
  const { stations } = useStations();
  const { users } = useUsers(); // Need users for assignment dropdowns
  
  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const defaultStationId = isDealer ? (currentStation?.id || "ALL") : (user?.stationId || "");

  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<MaintenanceSummaryMetrics | null>(null);

  const [filter, setFilter] = useState<MaintenanceFilter>({
    stationId: defaultStationId,
    status: "ALL",
    priority: "ALL",
    assetType: "ALL",
    search: "",
  });

  useEffect(() => {
    if (role === "DEALER_OWNER") {
      setFilter((prev) => ({
        ...prev,
        stationId: currentStation?.id || "ALL",
      }));
    }
  }, [role, currentStation?.id]);

  const [sortField, setSortField] = useState<MaintenanceSortField>("reportedAt");
  const [sortDirection, setSortDirection] = useState<MaintenanceSortDirection>("desc");

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const stationFilterId = filter.stationId === "ALL" ? undefined : filter.stationId;
      const data = await MockMaintenanceService.getMaintenanceRecords(filter);
      const metrics = await MockMaintenanceService.getSummaryMetrics(user.id, isDealer ? stationFilterId : user?.stationId);
      
      // Sort logic
      data.sort((a, b) => {
        let valA: any = a[sortField];
        let valB: any = b[sortField];
        
        // Custom sort for priority
        if (sortField === "priority") {
          const pOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
          valA = pOrder[a.priority as keyof typeof pOrder] || 0;
          valB = pOrder[b.priority as keyof typeof pOrder] || 0;
        }

        if (valA! < valB!) return sortDirection === "asc" ? -1 : 1;
        if (valA! > valB!) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });

      setRecords(data);
      setSummary(metrics);
    } catch (err) {
      setError("Failed to load maintenance records");
    } finally {
      setLoading(false);
    }
  }, [user, filter, sortField, sortDirection, isDealer]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilter = (newFilter: Partial<MaintenanceFilter>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  };

  const handleSort = (field: MaintenanceSortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc"); // Default to desc for new field
    }
  };

  // Mutations
  const createRecord = async (data: Partial<MaintenanceRecord>) => {
    if (!user) throw new Error("Unauthorized");
    const record = await MockMaintenanceService.createMaintenance(data, user.id, user.id);
    await loadData();
    return record;
  };

  const assignRecord = async (id: string, assignedTo: string) => {
    const record = await MockMaintenanceService.assignMaintenance(id, assignedTo);
    await loadData();
    return record;
  };

  const startWork = async (id: string) => {
    const record = await MockMaintenanceService.startMaintenance(id);
    await loadData();
    return record;
  };

  const completeWork = async (id: string, notes: string) => {
    const record = await MockMaintenanceService.completeMaintenance(id, notes);
    await loadData();
    return record;
  };

  const verifyWork = async (id: string, notes?: string) => {
    if (!user) throw new Error("Unauthorized");
    const record = await MockMaintenanceService.verifyMaintenance(id, user.id, notes);
    await loadData();
    return record;
  };

  const returnWork = async (id: string, notes: string) => {
    const record = await MockMaintenanceService.returnToInProgress(id, notes);
    await loadData();
    return record;
  };

  const closeRecord = async (id: string) => {
    const record = await MockMaintenanceService.closeMaintenance(id);
    await loadData();
    return record;
  };

  return {
    records,
    summary,
    loading,
    error,
    filter,
    sortField,
    sortDirection,
    stations,
    users,
    isDealer,
    handleFilter,
    handleSort,
    createRecord,
    assignRecord,
    startWork,
    completeWork,
    verifyWork,
    returnWork,
    closeRecord,
    refresh: loadData
  };
}
