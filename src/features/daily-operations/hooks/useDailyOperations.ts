import { useState, useCallback, useEffect } from "react";
import { MockDailyOperationsService } from "../services/dailyOperationsService";
import { DailyOperationsSummary, OperationalTask, OperationalActivity } from "@/types/daily-operations";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { format } from "date-fns";

export function useDailyOperations() {
  const { user, role } = useAuth();
  const { currentStation } = useShell();
  const isManager = role === "STATION_MANAGER";
  
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [summary, setSummary] = useState<DailyOperationsSummary | null>(null);
  const [tasks, setTasks] = useState<OperationalTask[]>([]);
  const [activities, setActivities] = useState<OperationalActivity[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const targetStationId = currentStation?.id || user?.stationId;

  const loadData = useCallback(async () => {
    if (!isManager || !targetStationId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      const [summaryData, tasksData, activityData] = await Promise.all([
        MockDailyOperationsService.getDailyOperationsSummary(targetStationId, dateStr),
        MockDailyOperationsService.getOperationalTasks(targetStationId, dateStr),
        MockDailyOperationsService.getOperationalActivity(targetStationId, dateStr)
      ]);

      setSummary(summaryData);
      setTasks(tasksData);
      setActivities(activityData);

    } catch (err) {
      setError("Failed to load daily operations data.");
    } finally {
      setLoading(false);
    }
  }, [isManager, targetStationId, selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const changeDate = (days: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  return {
    isManager,
    targetStationId,
    selectedDate,
    summary,
    tasks,
    activities,
    loading,
    error,
    refresh: loadData,
    changeDate
  };
}
