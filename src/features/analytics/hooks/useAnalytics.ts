import { useState, useEffect, useCallback } from "react";
import { AnalyticsFilter, AnalyticsDashboardData } from "@/types/analytics";
import { MockAnalyticsService } from "../services/analyticsService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useStations } from "@/features/stations/hooks/useStations";

export function useAnalytics() {
  const { user, role } = useAuth();
  const { stations } = useStations();
  
  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const defaultStationId = isDealer ? "ALL" : (user?.stationId || "");

  const [filter, setFilter] = useState<AnalyticsFilter>({
    stationId: defaultStationId,
    dateRange: "LAST_7_DAYS",
  });

  const [data, setData] = useState<AnalyticsDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const stationFilterId = isDealer ? (filter.stationId === "ALL" ? undefined : filter.stationId) : user?.stationId;
      
      const dashboardData = await MockAnalyticsService.getDashboardData({
        ...filter,
        stationId: stationFilterId
      });
      
      setData(dashboardData);
    } catch (err) {
      setError("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  }, [user, filter, isDealer]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]); // Auto-load on filter change since analytics filters are simple

  const handleFilter = (newFilter: Partial<AnalyticsFilter>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  };

  return {
    filter,
    handleFilter,
    data,
    loading,
    error,
    stations,
    isDealer,
    refresh: loadData
  };
}
