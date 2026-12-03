"use client";

import * as React from "react";
import { UserRole, AppPlane } from "@/types/common";
import { AuthUser } from "@/types/auth";
import { FuelStationSummary } from "@/types/station";
import { mockStations } from "@/mocks/stations";
import { mockNotifications } from "@/mocks/notifications";
import { SystemNotification } from "@/types/notification";
import { useAuth } from "@/lib/auth/AuthContext";
import { apiClient } from "@/lib/api/client";
import { MockNotificationService } from "@/features/notifications/services/notificationService";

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
  markAllNotificationsAsRead: () => void;
  markNotificationAsRead: (id: string) => void;
  logout: () => Promise<void>;
}

const ShellContext = React.createContext<ShellContextType | undefined>(undefined);

export function ShellProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = useAuth();
  const [liveStations, setLiveStations] = React.useState<FuelStationSummary[] | null>(null);
  const [selectedStationId, setSelectedStationId] = React.useState<string | null>("stn-01");
  const [isStationLoading, setIsStationLoading] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [liveNotifications, setLiveNotifications] = React.useState<SystemNotification[] | null>(null);

  const stations = React.useMemo(
    () => (auth.isAuthenticated && liveStations && liveStations.length > 0 ? liveStations : mockStations),
    [auth.isAuthenticated, liveStations]
  );

  const notifications = React.useMemo(
    () => (auth.isAuthenticated && liveNotifications ? liveNotifications : mockNotifications),
    [auth.isAuthenticated, liveNotifications]
  );

  React.useEffect(() => {
    if (!auth.isAuthenticated) {
      return;
    }

    let active = true;
    Promise.all([
      apiClient.get<FuelStationSummary[]>("/stations/summary"),
      MockNotificationService.getNotifications({}),
    ])
      .then(([fetchedStations, fetchedNotifications]) => {
        if (!active) return;
        if (fetchedStations.length > 0) {
          setLiveStations(fetchedStations);
          setSelectedStationId((prev) => {
            if (prev === null) return null;
            return fetchedStations.some((s) => s.id === prev) ? prev : fetchedStations[0].id;
          });
        }
        setLiveNotifications(fetchedNotifications);
      })
      .catch(() => {
        // Retain prior shell state if background refresh fails
      });

    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, auth.user?.id]);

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
    setLiveStations(null);
    setLiveNotifications(null);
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
    setTimeout(() => {
      setSelectedStationId(stationId);
      setIsStationLoading(false);
    }, 150);
  }, []);

  const markAllNotificationsAsRead = React.useCallback(() => {
    setLiveNotifications((prev) =>
      (prev ?? mockNotifications).map((n) => ({ ...n, status: "READ" }))
    );
    if (auth.isAuthenticated) {
      MockNotificationService.markAllAsRead().catch(() => {});
    }
  }, [auth.isAuthenticated]);

  const markNotificationAsRead = React.useCallback(
    (id: string) => {
      setLiveNotifications((prev) =>
        (prev ?? mockNotifications).map((n) =>
          n.id === id ? { ...n, status: "READ" } : n
        )
      );
      if (auth.isAuthenticated) {
        MockNotificationService.markAsRead(id).catch(() => {});
      }
    },
    [auth.isAuthenticated]
  );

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
