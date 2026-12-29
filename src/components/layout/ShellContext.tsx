"use client";

import * as React from "react";
import { UserRole, AppPlane } from "@/types/common";
import { AuthUser } from "@/types/auth";
import { FuelStationSummary } from "@/types/station";
import { SystemNotification } from "@/types/notification";
import { apiFetch } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/AuthContext";
import { stationService } from "@/features/stations/services/stationService";

interface ShellContextType {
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
  disabledFeatures: string[];
  markAllNotificationsAsRead: () => void;
  markNotificationAsRead: (id: string) => void;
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
  const [stations, setStations] = React.useState<FuelStationSummary[]>([]);
  const [selectedStationId, setSelectedStationId] = React.useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return sessionStorage.getItem(SELECTED_STATION_KEY);
    } catch {
      return null;
    }
  });
  const [isStationLoading, setIsStationLoading] = React.useState(false);

  const authUserId = auth.user?.id;
  const authPreferredStationId = auth.user?.stationId;
  const hasLoadedStationsRef = React.useRef(false);

  React.useEffect(() => {
    if (!auth.isAuthenticated || !authUserId) return;
    let active = true;

    async function loadStations() {
      if (!hasLoadedStationsRef.current) {
        setIsStationLoading(true);
      }
      try {
        const fetched = await stationService.getStations();
        if (!active) return;
        if (!fetched.length) {
          hasLoadedStationsRef.current = true;
          setStations([]);
          setSelectedStationId(null);
          return;
        }
        const summaries: FuelStationSummary[] = fetched.map((s) => ({
          id: s.id,
          name: s.name,
          code: s.code,
          location: [s.city, s.state].filter(Boolean).join(", "),
          dealerId: s.dealerId,
          dealerName: s.dealerName || "Vikramaditya Rao",
          status: s.status,
          dispenserCount: s.dispenserCount ?? 0,
          nozzleCount: s.nozzleCount ?? 0,
          tankCount: s.tankCount ?? 0,
        }));
        hasLoadedStationsRef.current = true;
        setStations(summaries);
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
            prev && summaries.some((s) => s.id === prev) ? prev : summaries[0].id
          );
        }
      } catch {
        // Keep fallback stations if backend is temporarily unreachable
      } finally {
        if (active) setIsStationLoading(false);
      }
    }

    loadStations();
    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, authUserId, authPreferredStationId]);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<SystemNotification[]>([]);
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

  React.useEffect(() => {
    if (!auth.isAuthenticated || !authUserId) {
      setNotifications([]);
      return;
    }
    let active = true;
    const loadNotifications = async () => {
      try {
        const qs = selectedStationId ? `?stationId=${encodeURIComponent(selectedStationId)}` : "";
        const data = await apiFetch<SystemNotification[]>(`/notifications${qs}`);
        if (active) setNotifications(data);
      } catch {
        // Keep current notifications on transient error
      }
    };
    loadNotifications();
    const timer = setInterval(loadNotifications, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [auth.isAuthenticated, authUserId, selectedStationId]);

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

  const markAllNotificationsAsRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, status: "READ" })));
    const qs = selectedStationId ? `?stationId=${encodeURIComponent(selectedStationId)}` : "";
    apiFetch(`/notifications/read-all${qs}`, { method: "PATCH" }).catch(() => {});
  }, [selectedStationId]);

  const markNotificationAsRead = React.useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "READ" } : n))
    );
    apiFetch(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }).catch(() => {});
  }, []);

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
      unreadNotificationCount,
      disabledFeatures,
      markAllNotificationsAsRead,
      markNotificationAsRead,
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
      unreadNotificationCount,
      disabledFeatures,
      markAllNotificationsAsRead,
      markNotificationAsRead,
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
