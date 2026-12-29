"use client";

import * as React from "react";
import { UserRole, AppPlane } from "@/types/common";
import { AuthUser } from "@/types/auth";
import { FuelStationSummary } from "@/types/station";
import { apiFetch } from "@/lib/api/client";
import { notificationService } from "@/features/notifications/services/notificationService";
import { SystemNotification } from "@/types/notification";
import { useAuth } from "@/lib/auth/AuthContext";
import { stationService } from "@/features/stations/services/stationService";

interface ShellContextType {
  disabledFeatures: string[];
  role: UserRole;
  setRole: (role: UserRole) => void;
  plane: AppPlane;
  user: AuthUser;
  currentStation: FuelStationSummary | null;
  stations: FuelStationSummary[];
  isStationLoading: boolean;
  selectStation: (stationId: string | null) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  notifications: SystemNotification[];
  unreadNotificationCount: number;
  notificationsLoading: boolean;
  notificationError: string | null;
  markAllNotificationsAsRead: (stationId?: string) => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  logout: () => Promise<void>;
}

const ShellContext = React.createContext<ShellContextType | undefined>(undefined);

const SELECTED_STATION_KEY = "bunkos_selected_station_id";

export function ShellProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = useAuth();
  const [stationList, setStationList] = React.useState<{
    userId: string; stations: FuelStationSummary[];
  } | null>(null);
  const [selectedStationId, setSelectedStationId] = React.useState<string | null>(null);
  const [isStationLoading, setIsStationLoading] = React.useState(false);

  const authUserId = auth.user?.id;
  const stations = React.useMemo(
    () => stationList && stationList.userId === authUserId ? stationList.stations : [],
    [stationList, authUserId]
  );
  const authPreferredStationId = auth.user?.stationId;


  React.useEffect(() => {
    if (!auth.isAuthenticated || !authUserId) return;
    let active = true;

    async function loadStations(userId: string) {
      setIsStationLoading(true);
      try {
        const fetched = await stationService.getStations();
        if (!active) return;
        const summaries: FuelStationSummary[] = fetched.map((s) => ({
          id: s.id,
          name: s.name,
          code: s.code,
          location: [s.city, s.state].filter(Boolean).join(", "),
          dealerId: s.dealerId,
          dealerName: s.dealerName || "",
          status: s.status,
          dispenserCount: s.dispenserCount ?? 0,
          nozzleCount: s.nozzleCount ?? 0,
          tankCount: s.tankCount ?? 0,
        }));
        setStationList({ userId, stations: summaries });
        let savedId: string | null = null;
        try {
          savedId = sessionStorage.getItem(SELECTED_STATION_KEY);
        } catch {
          // ignore
        }
        if (savedId && summaries.some((s) => s.id === savedId)) {
          setSelectedStationId(savedId);
        } else if (authPreferredStationId && summaries.some((s) => s.id === authPreferredStationId)) {
          setSelectedStationId(authPreferredStationId);
        } else {
          setSelectedStationId((prev) =>
            prev && summaries.some((s) => s.id === prev) ? prev : (summaries[0]?.id ?? null)
          );
        }
      } catch {
        if (active) {
          setStationList(null);
          setSelectedStationId(null);
        }
      } finally {
        if (active) setIsStationLoading(false);
      }
    }

    void loadStations(authUserId);
    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, authUserId, authPreferredStationId]);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);


  const currentStation = React.useMemo(() => {
    if (!selectedStationId) return null;
    return stations.find((s) => s.id === selectedStationId) || null;
  }, [selectedStationId, stations]);

  const activeUser: AuthUser = React.useMemo(() => {
    if (auth.user) return auth.user;

    return {
      id: "usr-guest",
      fullName: "Guest User",
      email: "",
      role: "DEALER_OWNER",
      plane: "WEB",
      status: "Inactive",
      permissions: [],
      createdAt: "",
    };
  }, [auth.user]);

  const logout = React.useCallback(async () => {
    setSelectedStationId(null);
    try {
      sessionStorage.removeItem(SELECTED_STATION_KEY);
    } catch {
      // ignore
    }
    await auth.logout();
  }, [auth]);

  const setRole = React.useCallback(
    (newRole: UserRole) => {
      auth.switchMockUser?.(newRole);
    },
    [auth]
  );

  const toggleSidebar = React.useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const selectStation = React.useCallback((stationId: string | null) => {
    setIsStationLoading(true);
    try {
      if (stationId) {
        sessionStorage.setItem(SELECTED_STATION_KEY, stationId);
      } else {
        sessionStorage.removeItem(SELECTED_STATION_KEY);
      }
    } catch {
      // ignore
    }
    setTimeout(() => {
      setSelectedStationId(stationId);
      setIsStationLoading(false);
    }, 150);
  }, []);

  const [disabledFeatures, setDisabledFeatures] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (!auth.isAuthenticated || !authUserId) {
      setDisabledFeatures([]);
      return;
    }
    let active = true;
    apiFetch<{ disabledFeatures: string[] }>("/control/my-features")
      .then((res) => {
        if (active && Array.isArray(res?.disabledFeatures)) {
          setDisabledFeatures(res.disabledFeatures);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, authUserId]);

  const stationScoped = auth.role === "STATION_MANAGER" || auth.role === "PUMP_OPERATOR";
  const stationId = stationScoped ? currentStation?.id : undefined;
  const scope = auth.isAuthenticated && authUserId && (!stationScoped || stationId)
    ? JSON.stringify([authUserId, auth.role, stationId]) : null;
  const [feed, setFeed] = React.useState<{
    scope: string;
    rows: SystemNotification[];
    error: string | null;
  } | null>(null);
  const requestId = React.useRef<symbol | null>(null);
  const notifications = React.useMemo(
    () => feed && feed.scope === scope ? feed.rows : [], [feed, scope]
  );
  const notificationsLoading = Boolean(scope && feed?.scope !== scope);
  const notificationError = feed?.scope === scope ? feed?.error ?? null : null;

  const refreshNotifications = React.useCallback(async () => {
    if (!scope) return;
    const request = Symbol();
    requestId.current = request;
    await notificationService.getNotifications({ stationId }).then(
      rows => {
        if (request === requestId.current) setFeed({ scope, rows, error: null });
      },
      () => {
        if (request === requestId.current) {
          setFeed({ scope, rows: [], error: "Failed to load notifications" });
        }
      }
    );
  }, [scope, stationId]);

  React.useEffect(() => {
    if (!scope) return;
    void refreshNotifications();
    const timer = window.setInterval(refreshNotifications, 30000);
    window.addEventListener("focus", refreshNotifications);
    return () => {
      requestId.current = null;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshNotifications);
    };
  }, [scope, refreshNotifications]);

  const markAllNotificationsAsRead = React.useCallback(async (filterStation?: string) => {
    if (!scope) return;
    const request = Symbol();
    requestId.current = request;
    try {
      await notificationService.markAllAsRead(stationId ?? filterStation);
      if (request === requestId.current) await refreshNotifications();
    } catch {
      if (request === requestId.current) setFeed(prev => prev && ({ ...prev, error: "Could not mark notifications as read." }));
    }
  }, [scope, stationId, refreshNotifications]);

  const markNotificationAsRead = React.useCallback(async (id: string) => {
    if (!scope) return;
    const request = Symbol();
    requestId.current = request;
    try {
      await notificationService.markAsRead(id);
      if (request === requestId.current) await refreshNotifications();
    } catch {
      if (request === requestId.current) setFeed(prev => prev && ({ ...prev, error: "Could not mark the notification as read." }));
    }
  }, [scope, refreshNotifications]);

  const unreadNotificationCount = React.useMemo(() => {
    return notifications.filter((n) => n.status === "UNREAD").length;
  }, [notifications]);

  const contextValue = React.useMemo<ShellContextType>(
    () => ({
      role: auth.role || "DEALER_OWNER",
      setRole,
      plane: auth.plane || "WEB",
      user: activeUser,
      currentStation,
      stations,
      isStationLoading,
      selectStation,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      setMobileMenuOpen,
      notifications,
      disabledFeatures,
      notificationsLoading,
      notificationError,
      unreadNotificationCount,
      markAllNotificationsAsRead,
      markNotificationAsRead,
      refreshNotifications,
      logout,
    }),
    [
      auth.role,
      auth.plane,
      logout,
      setRole,
      activeUser,
      currentStation,
      stations,
      isStationLoading,
      selectStation,
      sidebarCollapsed,
      toggleSidebar,
      mobileMenuOpen,
      notifications,
      disabledFeatures,
      notificationsLoading,
      notificationError,
      unreadNotificationCount,
      markAllNotificationsAsRead,
      markNotificationAsRead,
      refreshNotifications,
    ]
  );

  return (
    <ShellContext.Provider value={contextValue}>
      {children}
    </ShellContext.Provider>
  );
}

export function useShell(): ShellContextType {
  const context = React.useContext(ShellContext);
  if (!context) {
    throw new Error("useShell must be used within a ShellProvider");
  }
  return context;
}
