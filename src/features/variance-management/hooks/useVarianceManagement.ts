import { useState, useCallback, useEffect } from "react";
import { MockVarianceManagementService } from "../services/varianceManagementService";
import { 
  VarianceManagementItem, 
  VarianceFilter, 
  VarianceMetrics 
} from "@/types/variance-management";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";

export function useVarianceManagement() {
  const { user, role } = useAuth();
  const { currentStation } = useShell();
  const isManager = role === "STATION_MANAGER";
  
  const [items, setItems] = useState<VarianceManagementItem[]>([]);
  const [metrics, setMetrics] = useState<VarianceMetrics | null>(null);
  const [filters, setFilters] = useState<VarianceFilter>({});
  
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
        MockVarianceManagementService.getVariances(targetStationId, filters),
        MockVarianceManagementService.getMetrics(targetStationId)
      ]);

      setItems(itemsData);
      setMetrics(metricsData);
    } catch (err) {
      setError("Failed to load variance queue.");
    } finally {
      setLoading(false);
    }
  }, [isManager, targetStationId, filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const startReview = async (id: string) => {
    try {
      setMutatingId(id);
      await MockVarianceManagementService.startReview(id);
      await loadData();
      return true;
    } catch (err) {
      setError("Failed to start review.");
      return false;
    } finally {
      setMutatingId(null);
    }
  };

  const resolveVariance = async (id: string, resolutionNotes: string) => {
    try {
      setMutatingId(id);
      await MockVarianceManagementService.resolveVariance(id, resolutionNotes);
      await loadData();
      return true;
    } catch (err) {
      setError("Failed to resolve variance.");
      return false;
    } finally {
      setMutatingId(null);
    }
  };

  const dismissVariance = async (id: string, reason: string) => {
    try {
      setMutatingId(id);
      await MockVarianceManagementService.dismissVariance(id, reason);
      await loadData();
      return true;
    } catch (err) {
      setError("Failed to dismiss variance.");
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
    startReview,
    resolveVariance,
    dismissVariance
  };
}
