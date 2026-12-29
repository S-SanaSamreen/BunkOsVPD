import { useState, useEffect, useCallback } from "react";
import { SystemNotification, NotificationFilter } from "@/types/notification";
import { MockNotificationService } from "../services/notificationService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useStations } from "@/features/stations/hooks/useStations";
import { useShell } from "@/components/layout/ShellContext";

export function useNotifications() {
  const { user, role } = useAuth();
  const { stations } = useStations();
  const { currentStation, markNotificationAsRead: shellMarkRead, markAllNotificationsAsRead: shellMarkAllRead } = useShell();
  
  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const defaultStationId = isDealer ? (currentStation?.id || "ALL") : (user?.stationId || "");

  const [filter, setFilter] = useState<NotificationFilter>({
    stationId: defaultStationId,
    status: "ALL",
    severity: "ALL",
  });

  useEffect(() => {
    if (role === "DEALER_OWNER") {
      setFilter((prev) => ({
        ...prev,
        stationId: currentStation?.id || "ALL",
      }));
    }
  }, [role, currentStation?.id]);

  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const stationFilterId = isDealer ? (filter.stationId === "ALL" ? undefined : filter.stationId) : user?.stationId;
      
      const data = await MockNotificationService.getNotifications({
        ...filter,
        stationId: stationFilterId
      });
      
      // Also filter by role on the client for mock
      const roleFiltered = data.filter(n => n.recipientRoles.includes(role || ""));
      
      setNotifications(roleFiltered);
    } catch (err) {
      setError("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [user, role, filter, isDealer]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilter = (newFilter: Partial<NotificationFilter>) => {
    setFilter(prev => ({ ...prev, ...newFilter }));
  };

  const markAsRead = async (id: string) => {
    try {
      await MockNotificationService.markAsRead(id);
      shellMarkRead(id); // Sync topbar
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: "READ" } : n));
    } catch (err) {
      console.error("Failed to mark as read", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const stationFilterId = isDealer ? (filter.stationId === "ALL" ? undefined : filter.stationId) : user?.stationId;
      await MockNotificationService.markAllAsRead(stationFilterId || undefined);
      shellMarkAllRead(); // Sync topbar
      setNotifications(prev => prev.map(n => ({ ...n, status: "READ" })));
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  return {
    filter,
    handleFilter,
    notifications,
    loading,
    error,
    stations,
    isDealer,
    refresh: loadData,
    markAsRead,
    markAllAsRead
  };
}
