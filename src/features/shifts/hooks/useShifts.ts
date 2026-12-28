"use client";

import * as React from "react";
import {
  Shift,
  ShiftFormData,
  ShiftFilter,
  ShiftStatus,
  ShiftSummaryMetrics,
  ShiftSortField,
  ShiftSortDirection,
} from "@/types/shift";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { shiftService } from "../services/shiftService";
import { stationService } from "@/features/stations/services/stationService";
import { userService } from "@/features/users/services/userService";
import { useAuth } from "@/lib/auth/AuthContext";

export function useShifts() {
  const { user: authUser, role } = useAuth();

  const [shifts, setShifts] = React.useState<Shift[]>([]);
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [summary, setSummary] = React.useState<ShiftSummaryMetrics>({
    totalShifts: 0,
    openShifts: 0,
    pendingVerification: 0,
    closedShifts: 0,
    scheduledShifts: 0,
  });

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  // Filters and Sorting
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [statusFilter, setStatusFilter] = React.useState<ShiftStatus | "ALL">("ALL");
  const [stationFilter, setStationFilter] = React.useState<string | "ALL">("ALL");
  const [dateFilter, setDateFilter] = React.useState<string>("");
  const [sortField, setSortField] = React.useState<ShiftSortField>("shiftDate");
  const [sortDirection, setSortDirection] = React.useState<ShiftSortDirection>("desc");

  // Determine scoped station IDs for the current user
  const accessibleStationIds = React.useMemo<string[] | null>(() => {
    if (!authUser || role === "DEALER_OWNER") {
      return null; // All stations accessible to Dealer
    }
    const ids = new Set<string>();
    if (authUser.stationId) ids.add(authUser.stationId);
    if (authUser.assignedStations) {
      authUser.assignedStations.forEach((id) => ids.add(id));
    }
    return Array.from(ids);
  }, [authUser, role]);

  // Main data fetcher
  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filter: ShiftFilter = {};

      if (role === "PUMP_OPERATOR" && authUser) {
        filter.attendantId = authUser.id;
      } else if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
        filter.stationId = accessibleStationIds[0];
      }

      const [fetchedShifts, fetchedStations, fetchedUsers, fetchedSummary] = await Promise.all([
        shiftService.getShifts(filter),
        stationService.getStations(),
        userService.getUsers("dealer-01"),
        shiftService.getShiftSummary(filter),
      ]);

      setShifts(fetchedShifts);
      setStations(fetchedStations);
      setUsers(fetchedUsers);
      setSummary(fetchedSummary);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load shift records.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [role, authUser, accessibleStationIds]);

  React.useEffect(() => {
    let isSubscribed = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const filter: ShiftFilter = {};
        if (role === "PUMP_OPERATOR" && authUser) {
          filter.attendantId = authUser.id;
        } else if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
          filter.stationId = accessibleStationIds[0];
        }

        const [fetchedShifts, fetchedStations, fetchedUsers, fetchedSummary] = await Promise.all([
          shiftService.getShifts(filter),
          stationService.getStations(),
          userService.getUsers("dealer-01"),
          shiftService.getShiftSummary(filter),
        ]);

        if (isSubscribed) {
          setShifts(fetchedShifts);
          setStations(fetchedStations);
          setUsers(fetchedUsers);
          setSummary(fetchedSummary);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          const msg = err instanceof Error ? err.message : "Failed to load shift records.";
          setError(msg);
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    load();

    return () => {
      isSubscribed = false;
    };
  }, [role, authUser, accessibleStationIds]);

  // Lookup Maps
  const stationMap = React.useMemo(() => {
    const map = new Map<string, FuelStation>();
    stations.forEach((stn) => map.set(stn.id, stn));
    return map;
  }, [stations]);

  const userMap = React.useMemo(() => {
    const map = new Map<string, ManagedUser>();
    users.forEach((u) => {
      map.set(u.id, u);
      // Also map alternate mock IDs for compatibility
      if (u.id === "usr-mgr-01") map.set("usr-manager-01", u);
      if (u.id === "usr-op-01") map.set("usr-attendant-01", u);
    });
    return map;
  }, [users]);

  const getStationName = React.useCallback(
    (stationId: string): string => stationMap.get(stationId)?.name || stationId,
    [stationMap]
  );

  const getStationCode = React.useCallback(
    (stationId: string): string => stationMap.get(stationId)?.code || stationId,
    [stationMap]
  );

  const getUserName = React.useCallback(
    (userId: string): string => userMap.get(userId)?.name || userId,
    [userMap]
  );

  // Sorting Handler
  const handleSort = (field: ShiftSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Scoped Available Stations for UI filters & forms
  const availableStations = React.useMemo(() => {
    if (!accessibleStationIds) return stations;
    return stations.filter((s) => accessibleStationIds.includes(s.id));
  }, [stations, accessibleStationIds]);

  // Filtered & Sorted shifts computation
  const filteredAndSortedShifts = React.useMemo(() => {
    let result = [...shifts];

    // Station scoping filter
    if (accessibleStationIds && accessibleStationIds.length > 0) {
      result = result.filter((s) => accessibleStationIds.includes(s.stationId));
    }

    // Role-specific Attendant filter
    if (role === "PUMP_OPERATOR" && authUser) {
      const currentAttendantId = authUser.id;
      result = result.filter(
        (s) =>
          s.attendantIds.includes(currentAttendantId) ||
          (currentAttendantId.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
      );
    }

    // Station dropdown filter
    if (stationFilter !== "ALL") {
      result = result.filter((s) => s.stationId === stationFilter);
    }

    // Status filter
    if (statusFilter !== "ALL") {
      result = result.filter((s) => s.status === statusFilter);
    }

    // Date filter
    if (dateFilter.trim()) {
      result = result.filter((s) => s.shiftDate === dateFilter);
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.shiftCode.toLowerCase().includes(q) ||
          getStationName(s.stationId).toLowerCase().includes(q) ||
          getUserName(s.managerId).toLowerCase().includes(q) ||
          s.notes?.toLowerCase().includes(q)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "shiftDate":
          comparison = new Date(a.shiftDate).getTime() - new Date(b.shiftDate).getTime();
          break;
        case "shiftCode":
          comparison = a.shiftCode.localeCompare(b.shiftCode);
          break;
        case "stationId":
          comparison = getStationName(a.stationId).localeCompare(getStationName(b.stationId));
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "startTime":
          comparison = a.startTime.localeCompare(b.startTime);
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
  }, [
    shifts,
    accessibleStationIds,
    role,
    authUser,
    stationFilter,
    statusFilter,
    dateFilter,
    searchQuery,
    sortField,
    sortDirection,
    getStationName,
    getUserName,
  ]);

  // Mutation Actions
  const createShift = async (data: ShiftFormData): Promise<Shift> => {
    setIsMutating(true);
    try {
      const created = await shiftService.createShift(data);
      await fetchData();
      return created;
    } finally {
      setIsMutating(false);
    }
  };

  const updateShift = async (shiftId: string, data: ShiftFormData): Promise<Shift> => {
    setIsMutating(true);
    try {
      const updated = await shiftService.updateShift(shiftId, data);
      await fetchData();
      return updated;
    } finally {
      setIsMutating(false);
    }
  };

  const startShift = async (shiftId: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const started = await shiftService.startShift(shiftId);
      await fetchData();
      return started;
    } finally {
      setIsMutating(false);
    }
  };

  const submitShift = async (shiftId: string, notes?: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const submitted = await shiftService.submitShift(shiftId, notes);
      await fetchData();
      return submitted;
    } finally {
      setIsMutating(false);
    }
  };

  const beginVerification = async (shiftId: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const verifying = await shiftService.beginVerification(shiftId);
      await fetchData();
      return verifying;
    } finally {
      setIsMutating(false);
    }
  };

  const verifyShift = async (shiftId: string, notes?: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const verified = await shiftService.verifyShift(shiftId, notes);
      await fetchData();
      return verified;
    } finally {
      setIsMutating(false);
    }
  };

  const returnShiftForRevision = async (shiftId: string, notes: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const returned = await shiftService.returnShiftForRevision(shiftId, notes);
      await fetchData();
      return returned;
    } finally {
      setIsMutating(false);
    }
  };

  const closeShift = async (shiftId: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const closed = await shiftService.closeShift(shiftId);
      await fetchData();
      return closed;
    } finally {
      setIsMutating(false);
    }
  };

  const cancelShift = async (shiftId: string, reason?: string): Promise<Shift> => {
    setIsMutating(true);
    try {
      const cancelled = await shiftService.cancelShift(shiftId, reason);
      await fetchData();
      return cancelled;
    } finally {
      setIsMutating(false);
    }
  };

  // Role Action Permissions
  const canCreateShift = role === "STATION_MANAGER" || role === "DEALER_OWNER";

  const canStartShift = React.useCallback(
    (shift: Shift): boolean => {
      if (shift.status !== "Scheduled") return false;
      if (role !== "STATION_MANAGER" && role !== "DEALER_OWNER") return false;
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      return shift.shiftDate === today;
    },
    [role]
  );

  const canSubmitShift = React.useCallback(
    (shift: Shift): boolean => {
      if (shift.status !== "Open") return false;
      if (role === "PUMP_OPERATOR" || role === "STATION_MANAGER" || role === "DEALER_OWNER") return true;
      return false;
    },
    [role]
  );

  const canVerifyShift = React.useCallback(
    (shift: Shift): boolean => {
      if (shift.status !== "Submitted" && shift.status !== "Under Verification") return false;
      return role === "STATION_MANAGER" || role === "DEALER_OWNER";
    },
    [role]
  );

  const canCloseShift = React.useCallback(
    (shift: Shift): boolean => shift.status === "Verified" && (role === "STATION_MANAGER" || role === "DEALER_OWNER"),
    [role]
  );

  const canCancelShift = React.useCallback(
    (shift: Shift): boolean => shift.status === "Scheduled" && (role === "STATION_MANAGER" || role === "DEALER_OWNER"),
    [role]
  );

  return {
    shifts,
    filteredAndSortedShifts,
    stations: availableStations,
    allStations: stations,
    users,
    stationMap,
    userMap,
    summary,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    stationFilter,
    setStationFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch: fetchData,
    createShift,
    updateShift,
    startShift,
    submitShift,
    beginVerification,
    verifyShift,
    returnShiftForRevision,
    closeShift,
    cancelShift,
    getStationName,
    getStationCode,
    getUserName,
    canCreateShift,
    canStartShift,
    canSubmitShift,
    canVerifyShift,
    canCloseShift,
    canCancelShift,
    role,
  };
}
