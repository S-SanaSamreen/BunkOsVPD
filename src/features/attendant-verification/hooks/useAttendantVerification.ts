import { useState, useCallback, useEffect } from "react";
import { MockAttendantVerificationService } from "../services/attendantVerificationService";
import { 
  AttendantVerificationItem, 
  VerificationFilter, 
  VerificationMetrics 
} from "@/types/attendant-verification";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";

export function useAttendantVerification() {
  const { user, role } = useAuth();
  const { currentStation } = useShell();
  const isManager = role === "STATION_MANAGER";
  
  const [items, setItems] = useState<AttendantVerificationItem[]>([]);
  const [metrics, setMetrics] = useState<VerificationMetrics | null>(null);
  const [filters, setFilters] = useState<VerificationFilter>({});
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  const targetStationId = currentStation?.id || user?.stationId;

  const loadData = useCallback(async () => {
    if (!isManager || !targetStationId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [itemsData, metricsData] = await Promise.all([
        MockAttendantVerificationService.getVerificationQueue(targetStationId, filters),
        MockAttendantVerificationService.getMetrics(targetStationId)
      ]);

      setItems(itemsData);
      setMetrics(metricsData);
    } catch (err) {
      setError("Failed to load verification queue.");
    } finally {
      setLoading(false);
    }
  }, [isManager, targetStationId, filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const verifyItem = async (id: string, notes?: string) => {
    try {
      setMutatingId(id);
      await MockAttendantVerificationService.verifyItem(id, notes);
      await loadData();
      return true;
    } catch (err) {
      setError("Failed to verify item.");
      return false;
    } finally {
      setMutatingId(null);
    }
  };

  const returnItem = async (id: string, reason: string) => {
    try {
      setMutatingId(id);
      await MockAttendantVerificationService.returnItemForCorrection(id, reason);
      await loadData();
      return true;
    } catch (err) {
      setError("Failed to return item.");
      return false;
    } finally {
      setMutatingId(null);
    }
  };

  return {
    isManager,
    targetStationId,
    items,
    metrics,
    filters,
    setFilters,
    loading,
    error,
    mutatingId,
    refresh: loadData,
    verifyItem,
    returnItem
  };
}
