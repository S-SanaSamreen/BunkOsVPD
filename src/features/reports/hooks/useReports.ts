import { useState, useEffect, useCallback } from "react";
import { ReportCategory, ReportFilter, ReportDataset } from "@/types/reports";
import { MockReportService } from "../services/reportService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useStations } from "@/features/stations/hooks/useStations";

export function useReports() {
  const { user, role } = useAuth();
  const { stations } = useStations();
  
  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const defaultStationId = isDealer ? "ALL" : (user?.stationId || "");

  const [category, setCategory] = useState<ReportCategory>("SALES");
  const [filter, setFilter] = useState<ReportFilter>({
    stationId: defaultStationId,
  });

  const [dataset, setDataset] = useState<ReportDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const stationFilterId = isDealer ? (filter.stationId === "ALL" ? undefined : filter.stationId) : user?.stationId;
      
      const data = await MockReportService.getReport(category, {
        ...filter,
        stationId: stationFilterId
      });
      
      setDataset(data);
    } catch (err) {
      setError("Failed to load report data");
    } finally {
      setLoading(false);
    }
  }, [user, category, filter, isDealer]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]); // Load on category change

  // Don't auto-load on filter changes to avoid spamming while user configures filters.
  // Instead, the component will provide an "Apply" button or similar, or we can just debounce.
  // For simplicity, we'll expose a refresh function.

  const handleFilter = (newFilter: Partial<ReportFilter>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  };

  return {
    category,
    setCategory,
    filter,
    handleFilter,
    dataset,
    loading,
    error,
    stations,
    isDealer,
    refresh: loadData
  };
}
