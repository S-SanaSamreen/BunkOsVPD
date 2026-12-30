import { useState } from "react";
import { NotificationFilter } from "@/types/notification";
import { useStations } from "@/features/stations/hooks/useStations";
import { useShell } from "@/components/layout/ShellContext";

export function useNotifications() {
  const { stations } = useStations();
  const {
    role, currentStation, notifications: feed, notificationsLoading, notificationError,
    markNotificationAsRead, markAllNotificationsAsRead, refreshNotifications,
  } = useShell();
  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const defaultStationId = isDealer ? currentStation?.id ?? "ALL" : "ALL";
  const [previousStationId, setPreviousStationId] = useState(defaultStationId);
  const [filter, setFilter] = useState<NotificationFilter>({
    stationId: defaultStationId, status: "ALL", severity: "ALL",
  });
  if (previousStationId !== defaultStationId) {
    setPreviousStationId(defaultStationId);
    setFilter({ ...filter, stationId: defaultStationId });
  }
  const stationId = isDealer ? filter.stationId : undefined;
  // The bell and the full list share one user-scoped feed and refresh together.
  const notifications = feed.filter(row =>
    (!stationId || stationId === "ALL" || row.stationId === stationId) &&
    (!filter.status || filter.status === "ALL" || row.status === filter.status) &&
    (!filter.severity || filter.severity === "ALL" || row.severity === filter.severity)
  );
  return {
    filter,
    handleFilter: (next: Partial<NotificationFilter>) => setFilter(prev => ({ ...prev, ...next })),
    notifications,
    loading: notificationsLoading,
    error: notificationError,
    stations,
    isDealer,
    refresh: refreshNotifications,
    markAsRead: markNotificationAsRead,
    markAllAsRead: () => markAllNotificationsAsRead(stationId),
  };
}
