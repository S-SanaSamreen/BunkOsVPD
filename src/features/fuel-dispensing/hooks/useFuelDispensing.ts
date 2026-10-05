"use client";

import * as React from "react";
import {
  FuelDispensingRecord,
  FuelDispensingStatus,
  FuelDispensingFormData,
  FuelDispensingFilter,
  FuelDispensingSummaryMetrics,
  FuelDispensingSortField,
  FuelDispensingSortDirection,
} from "@/types/fuel-dispensing";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { FuelDispenser } from "@/types/dispenser";
import { ManagedUser } from "@/types/user";
import { fuelDispensingService } from "../services/fuelDispensingService";
import { stationService } from "@/features/stations/services/stationService";
import { shiftService } from "@/features/shifts/services/shiftService";
import { dispenserService } from "@/features/dispensers/services/dispenserService";
import { userService } from "@/features/users/services/userService";
import { useAuth } from "@/lib/auth/AuthContext";

export function useFuelDispensing() {
  const { user: authUser, role } = useAuth();

  const [records, setRecords] = React.useState<FuelDispensingRecord[]>([]);
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [shifts, setShifts] = React.useState<Shift[]>([]);
  const [dispensersByStation, setDispensersByStation] = React.useState<Map<string, FuelDispenser[]>>(
    new Map()
  );
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [summary, setSummary] = React.useState<FuelDispensingSummaryMetrics>({
    totalRecords: 0,
    submitted: 0,
    underReview: 0,
    reviewed: 0,
    draft: 0,
    totalDispensedVolume: 0,
  });

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [stationFilter, setStationFilter] = React.useState<string | "ALL">("ALL");
  const [shiftFilter, setShiftFilter] = React.useState<string | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<FuelDispensingStatus | "ALL">("ALL");
  const [fuelTypeFilter, setFuelTypeFilter] = React.useState<string | "ALL">("ALL");
  const [dispenserFilter, setDispenserFilter] = React.useState<string | "ALL">("ALL");
  const [dateFilter, setDateFilter] = React.useState<string>("");
  const [sortField, setSortField] = React.useState<FuelDispensingSortField>("recordedAt");
  const [sortDirection, setSortDirection] = React.useState<FuelDispensingSortDirection>("desc");

  // Determine accessible station IDs
  const accessibleStationIds = React.useMemo<string[] | null>(() => {
    if (!authUser || role === "DEALER_OWNER") return null;
    const ids = new Set<string>();
    if (authUser.stationId) ids.add(authUser.stationId);
    if (authUser.assignedStations) {
      authUser.assignedStations.forEach((id) => ids.add(id));
    }
    return Array.from(ids);
  }, [authUser, role]);

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filter: FuelDispensingFilter = {};
      if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
        filter.stationId = accessibleStationIds[0];
      }

      const [fetchedRecords, fetchedStations, fetchedShifts, fetchedUsers, fetchedSummary] =
        await Promise.all([
          fuelDispensingService.getRecords(filter),
          stationService.getStations(),
          shiftService.getShifts(),
          userService.getUsers("dealer-01"),
          fuelDispensingService.getSummary(filter),
        ]);

      setRecords(fetchedRecords);
      setStations(fetchedStations);
      setShifts(fetchedShifts);
      setUsers(fetchedUsers);
      setSummary(fetchedSummary);

      // Load dispensers for stations
      const dspMap = new Map<string, FuelDispenser[]>();
      await Promise.all(
        fetchedStations.map(async (stn) => {
          const dsps = await dispenserService.getDispensers(stn.id);
          dspMap.set(stn.id, dsps);
        })
      );
      setDispensersByStation(dspMap);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load fuel dispensing records.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [role, accessibleStationIds]);

  React.useEffect(() => {
    let isSubscribed = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const filter: FuelDispensingFilter = {};
        if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
          filter.stationId = accessibleStationIds[0];
        }

        const [fetchedRecords, fetchedStations, fetchedShifts, fetchedUsers, fetchedSummary] =
          await Promise.all([
            fuelDispensingService.getRecords(filter),
            stationService.getStations(),
            shiftService.getShifts(),
            userService.getUsers("dealer-01"),
            fuelDispensingService.getSummary(filter),
          ]);

        if (isSubscribed) {
          setRecords(fetchedRecords);
          setStations(fetchedStations);
          setShifts(fetchedShifts);
          setUsers(fetchedUsers);
          setSummary(fetchedSummary);
        }

        const dspMap = new Map<string, FuelDispenser[]>();
        await Promise.all(
          fetchedStations.map(async (stn) => {
            const dsps = await dispenserService.getDispensers(stn.id);
            dspMap.set(stn.id, dsps);
          })
        );

        if (isSubscribed) {
          setDispensersByStation(dspMap);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          const msg = err instanceof Error ? err.message : "Failed to load fuel dispensing records.";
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
  }, [role, accessibleStationIds]);

  // Lookup maps
  const stationMap = React.useMemo(() => {
    const map = new Map<string, FuelStation>();
    stations.forEach((s) => map.set(s.id, s));
    return map;
  }, [stations]);

  const shiftMap = React.useMemo(() => {
    const map = new Map<string, Shift>();
    shifts.forEach((s) => map.set(s.id, s));
    return map;
  }, [shifts]);

  const userMap = React.useMemo(() => {
    const map = new Map<string, ManagedUser>();
    users.forEach((u) => {
      map.set(u.id, u);
      if (u.id === "usr-op-01") map.set("usr-attendant-01", u);
      if (u.id === "usr-mgr-01") map.set("usr-manager-01", u);
    });
    return map;
  }, [users]);

  // Helper resolvers
  const getStationName = React.useCallback(
    (id: string): string => stationMap.get(id)?.name || id,
    [stationMap]
  );

  const getShiftCode = React.useCallback(
    (id: string): string => shiftMap.get(id)?.shiftCode || id,
    [shiftMap]
  );

  const getShiftName = React.useCallback(
    (id: string): string => shiftMap.get(id)?.name || id,
    [shiftMap]
  );

  const getUserName = React.useCallback(
    (id: string): string => userMap.get(id)?.name || id,
    [userMap]
  );

  const getDispensersForStation = React.useCallback(
    (stationId: string): FuelDispenser[] => {
      return dispensersByStation.get(stationId) || [];
    },
    [dispensersByStation]
  );

  // Sorting
  const handleSort = (field: FuelDispensingSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Scoped Shifts and Stations based on user role
  const availableShifts = React.useMemo(() => {
    if (!authUser) return shifts;
    if (role === "PUMP_OPERATOR") {
      const attId = authUser.id;
      return shifts.filter(
        (s) =>
          s.attendantIds.includes(attId) ||
          (attId.includes("attendant") && s.attendantIds.some((id) => id.includes("op-01")))
      );
    }
    if (role === "STATION_MANAGER" && accessibleStationIds) {
      return shifts.filter((s) => accessibleStationIds.includes(s.stationId));
    }
    return shifts;
  }, [shifts, authUser, role, accessibleStationIds]);

  const availableStations = React.useMemo(() => {
    if (!accessibleStationIds) return stations;
    return stations.filter((s) => accessibleStationIds.includes(s.id));
  }, [stations, accessibleStationIds]);

  // Filtered and Sorted records
  const filteredAndSortedRecords = React.useMemo(() => {
    let result = [...records];

    // Scoping for manager / attendant
    if (role === "PUMP_OPERATOR" && authUser) {
      const allowedShiftIds = new Set(availableShifts.map((s) => s.id));
      result = result.filter((r) => allowedShiftIds.has(r.shiftId));
    } else if (role === "STATION_MANAGER" && accessibleStationIds) {
      result = result.filter((r) => accessibleStationIds.includes(r.stationId));
    }

    if (stationFilter !== "ALL") {
      result = result.filter((r) => r.stationId === stationFilter);
    }

    if (shiftFilter !== "ALL") {
      result = result.filter((r) => r.shiftId === shiftFilter);
    }

    if (statusFilter !== "ALL") {
      result = result.filter((r) => r.status === statusFilter);
    }

    if (fuelTypeFilter !== "ALL") {
      result = result.filter((r) => r.fuelType.id === fuelTypeFilter);
    }

    if (dispenserFilter !== "ALL") {
      result = result.filter((r) => r.dispenserId === dispenserFilter);
    }

    if (dateFilter.trim()) {
      result = result.filter((r) => r.recordedAt.startsWith(dateFilter));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (r) =>
          getShiftCode(r.shiftId).toLowerCase().includes(q) ||
          getStationName(r.stationId).toLowerCase().includes(q) ||
          getUserName(r.recordedBy).toLowerCase().includes(q) ||
          r.nozzleId.toLowerCase().includes(q) ||
          r.dispenserId.toLowerCase().includes(q) ||
          r.fuelType.name.toLowerCase().includes(q) ||
          r.notes?.toLowerCase().includes(q) ||
          r.reviewNotes?.toLowerCase().includes(q)
      );
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "recordedAt":
          comparison = new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime();
          break;
        case "stationId":
          comparison = getStationName(a.stationId).localeCompare(getStationName(b.stationId));
          break;
        case "shiftId":
          comparison = getShiftCode(a.shiftId).localeCompare(getShiftCode(b.shiftId));
          break;
        case "dispensedQuantity":
          comparison = (a.dispensedQuantity || 0) - (b.dispensedQuantity || 0);
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "fuelType":
          comparison = a.fuelType.name.localeCompare(b.fuelType.name);
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [
    records,
    role,
    authUser,
    availableShifts,
    accessibleStationIds,
    stationFilter,
    shiftFilter,
    statusFilter,
    fuelTypeFilter,
    dispenserFilter,
    dateFilter,
    searchQuery,
    sortField,
    sortDirection,
    getStationName,
    getShiftCode,
    getUserName,
  ]);

  // Mutations
  const createOrUpdateRecord = async (data: FuelDispensingFormData) => {
    setIsMutating(true);
    try {
      const recorderId = authUser?.id || "usr-attendant-01";
      const res = await fuelDispensingService.createOrUpdateRecord(data, recorderId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const submitShiftRecords = async (shiftId: string) => {
    setIsMutating(true);
    try {
      const res = await fuelDispensingService.submitShiftRecords(shiftId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const beginReview = async (shiftId: string) => {
    setIsMutating(true);
    try {
      const res = await fuelDispensingService.beginReview(shiftId);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const reviewShiftRecords = async (
    shiftId: string,
    reviewNotes?: string
  ) => {
    setIsMutating(true);
    try {
      const reviewerId = authUser?.id || "usr-mgr-01";
      const res = await fuelDispensingService.reviewShiftRecords(
        shiftId,
        reviewerId,
        reviewNotes
      );
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  return {
    records,
    filteredAndSortedRecords,
    stations: availableStations,
    shifts: availableShifts,
    allShifts: shifts,
    users,
    summary,
    stationMap,
    shiftMap,
    userMap,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    stationFilter,
    setStationFilter,
    shiftFilter,
    setShiftFilter,
    statusFilter,
    setStatusFilter,
    fuelTypeFilter,
    setFuelTypeFilter,
    dispenserFilter,
    setDispenserFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch: fetchData,
    createOrUpdateRecord,
    submitShiftRecords,
    beginReview,
    reviewShiftRecords,
    getStationName,
    getShiftCode,
    getShiftName,
    getUserName,
    getDispensersForStation,
    role,
    currentUserId: authUser?.id,
  };
}
