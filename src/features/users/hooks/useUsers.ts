"use client";

import * as React from "react";
import {
  ManagedUser,
  UserFormData,
  UserSummaryMetrics,
  UserSortField,
  SortDirection,
} from "@/types/user";
import { WebRole } from "@/types/common";
import { FuelStation } from "@/types/station";
import { userService } from "../services/userService";
import { stationService } from "@/features/stations/services/stationService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";

export function useUsers(dealerId: string = "dealer-01") {
  const { user: authUser, role } = useAuth();
  const { currentStation } = useShell();
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [summary, setSummary] = React.useState<UserSummaryMetrics>({
    totalUsers: 0,
    activeUsers: 0,
    stationManagers: 0,
    pumpAttendants: 0,
  });

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  // Filters and Sorting
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [roleFilter, setRoleFilter] = React.useState<WebRole | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<"Active" | "Inactive" | "ALL">("ALL");
  const [stationFilter, setStationFilter] = React.useState<string | "ALL">(
    role === "DEALER_OWNER" && currentStation?.id ? currentStation.id : "ALL"
  );

  React.useEffect(() => {
    if (role === "DEALER_OWNER") {
      setStationFilter(currentStation?.id || "ALL");
    }
  }, [role, currentStation?.id]);
  const [sortField, setSortField] = React.useState<UserSortField>("createdAt");
  const [sortDirection, setSortDirection] = React.useState<SortDirection>("desc");

  // Fetch users, summary, and station lookup list
  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [fetchedUsers, fetchedSummary, fetchedStations] = await Promise.all([
        userService.getUsers(dealerId),
        userService.getUserSummary(dealerId),
        stationService.getStations(),
      ]);
      setUsers(fetchedUsers);
      setSummary(fetchedSummary);
      setStations(fetchedStations);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load users.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [dealerId]);

  React.useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [fetchedUsers, fetchedSummary, fetchedStations] = await Promise.all([
          userService.getUsers(dealerId),
          userService.getUserSummary(dealerId),
          stationService.getStations(),
        ]);
        if (isSubscribed) {
          setUsers(fetchedUsers);
          setSummary(fetchedSummary);
          setStations(fetchedStations);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          const msg = err instanceof Error ? err.message : "Failed to load users.";
          setError(msg);
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isSubscribed = false;
    };
  }, [dealerId]);

  // Handle column sort toggle
  const handleSort = (field: UserSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Station mapping helper
  const stationMap = React.useMemo(() => {
    const map = new Map<string, FuelStation>();
    stations.forEach((stn) => map.set(stn.id, stn));
    return map;
  }, [stations]);

  const getStationName = React.useCallback(
    (stationId: string): string => {
      return stationMap.get(stationId)?.name || stationId;
    },
    [stationMap]
  );

  const getStationCode = React.useCallback(
    (stationId: string): string => {
      return stationMap.get(stationId)?.code || stationId;
    },
    [stationMap]
  );

  // Check if a user matches the currently logged in dealer
  const isCurrentUser = React.useCallback(
    (userId: string): boolean => {
      if (!authUser) return false;
      return authUser.id === userId || authUser.email === users.find((u) => u.id === userId)?.email;
    },
    [authUser, users]
  );

  // Filter and sort computation
  const filteredAndSortedUsers = React.useMemo(() => {
    let result = [...users];

    // Filter by role
    if (roleFilter !== "ALL") {
      result = result.filter((u) => u.role === roleFilter);
    }

    // Filter by status
    if (statusFilter !== "ALL") {
      result = result.filter((u) => u.status === statusFilter);
    }

    // Filter by station
    if (stationFilter !== "ALL") {
      result = result.filter(
        (u) =>
          u.stationIds.includes(stationFilter) ||
          (u.role === "DEALER_OWNER" && u.stationIds.length === 0)
      );
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "role":
          comparison = a.role.localeCompare(b.role);
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "createdAt":
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "updatedAt":
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [users, roleFilter, statusFilter, stationFilter, searchQuery, sortField, sortDirection]);

  // Mutations
  const createUser = async (formData: UserFormData): Promise<ManagedUser> => {
    setIsMutating(true);
    try {
      const created = await userService.createUser(dealerId, formData);
      await fetchData();
      return created;
    } finally {
      setIsMutating(false);
    }
  };

  const updateUser = async (userId: string, formData: UserFormData): Promise<ManagedUser> => {
    setIsMutating(true);
    try {
      const updated = await userService.updateUser(dealerId, userId, formData);
      await fetchData();
      return updated;
    } finally {
      setIsMutating(false);
    }
  };

  const toggleUserStatus = async (
    userId: string,
    nextStatus: "Active" | "Inactive"
  ): Promise<ManagedUser> => {
    // Current user protection
    if (isCurrentUser(userId) && nextStatus === "Inactive") {
      throw new Error("You cannot deactivate your own active account.");
    }

    setIsMutating(true);
    try {
      const updated = await userService.updateUserStatus(dealerId, userId, nextStatus);
      await fetchData();
      return updated;
    } finally {
      setIsMutating(false);
    }
  };

  return {
    users,
    filteredAndSortedUsers,
    summary,
    stations,
    stationMap,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    stationFilter,
    setStationFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch: fetchData,
    createUser,
    updateUser,
    toggleUserStatus,
    getStationName,
    getStationCode,
    isCurrentUser,
  };
}
