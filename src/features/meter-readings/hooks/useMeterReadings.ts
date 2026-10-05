"use client";

import * as React from "react";
import {
  MeterReading,
  MeterReadingType,
  MeterReadingStatus,
  ShiftMeterReadingsFormData,
  MeterReadingFilter,
  MeterReadingSummaryMetrics,
  MeterReadingSortField,
  MeterReadingSortDirection,
} from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { FuelDispenser } from "@/types/dispenser";
import { ManagedUser } from "@/types/user";
import { meterReadingService } from "../services/meterReadingService";
import { stationService } from "@/features/stations/services/stationService";
import { shiftService } from "@/features/shifts/services/shiftService";
import { dispenserService } from "@/features/dispensers/services/dispenserService";
import { userService } from "@/features/users/services/userService";
import { useAuth } from "@/lib/auth/AuthContext";

export function useMeterReadings() {
  const { user: authUser, role } = useAuth();

  const [readings, setReadings] = React.useState<MeterReading[]>([]);
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [shifts, setShifts] = React.useState<Shift[]>([]);
  const [dispensersByStation, setDispensersByStation] = React.useState<Map<string, FuelDispenser[]>>(
    new Map()
  );
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [summary, setSummary] = React.useState<MeterReadingSummaryMetrics>({
    totalReadings: 0,
    pendingVerification: 0,
    verified: 0,
    returned: 0,
    openingReadings: 0,
    closingReadings: 0,
  });

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [stationFilter, setStationFilter] = React.useState<string | "ALL">("ALL");
  const [shiftFilter, setShiftFilter] = React.useState<string | "ALL">("ALL");
  const [readingTypeFilter, setReadingTypeFilter] = React.useState<MeterReadingType | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<MeterReadingStatus | "ALL">("ALL");
  const [dateFilter, setDateFilter] = React.useState<string>("");
  const [sortField, setSortField] = React.useState<MeterReadingSortField>("recordedAt");
  const [sortDirection, setSortDirection] = React.useState<MeterReadingSortDirection>("desc");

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
      const filter: MeterReadingFilter = {};
      if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
        filter.stationId = accessibleStationIds[0];
      }

      const [fetchedReadings, fetchedStations, fetchedShifts, fetchedUsers, fetchedSummary] =
        await Promise.all([
          meterReadingService.getReadings(filter),
          stationService.getStations(),
          shiftService.getShifts(),
          userService.getUsers("dealer-01"),
          meterReadingService.getSummary(filter),
        ]);

      setReadings(fetchedReadings);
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
      const msg = err instanceof Error ? err.message : "Failed to load meter readings.";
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
        const filter: MeterReadingFilter = {};
        if (role === "STATION_MANAGER" && accessibleStationIds && accessibleStationIds.length === 1) {
          filter.stationId = accessibleStationIds[0];
        }

        const [fetchedReadings, fetchedStations, fetchedShifts, fetchedUsers, fetchedSummary] =
          await Promise.all([
            meterReadingService.getReadings(filter),
            stationService.getStations(),
            shiftService.getShifts(),
            userService.getUsers("dealer-01"),
            meterReadingService.getSummary(filter),
          ]);

        if (isSubscribed) {
          setReadings(fetchedReadings);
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
          const msg = err instanceof Error ? err.message : "Failed to load meter readings.";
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
  const handleSort = (field: MeterReadingSortField) => {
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

  // Filtered and Sorted readings
  const filteredAndSortedReadings = React.useMemo(() => {
    let result = [...readings];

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

    if (readingTypeFilter !== "ALL") {
      result = result.filter((r) => r.readingType === readingTypeFilter);
    }

    if (statusFilter !== "ALL") {
      result = result.filter((r) => r.status === statusFilter);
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
          r.notes?.toLowerCase().includes(q) ||
          r.returnReason?.toLowerCase().includes(q)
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
        case "readingType":
          comparison = a.readingType.localeCompare(b.readingType);
          break;
        case "readingValue":
          comparison = a.readingValue - b.readingValue;
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        default:
          comparison = 0;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [
    readings,
    role,
    authUser,
    availableShifts,
    accessibleStationIds,
    stationFilter,
    shiftFilter,
    readingTypeFilter,
    statusFilter,
    dateFilter,
    searchQuery,
    sortField,
    sortDirection,
    getStationName,
    getShiftCode,
    getUserName,
  ]);

  // Mutations
  const saveShiftReadings = async (data: ShiftMeterReadingsFormData) => {
    setIsMutating(true);
    try {
      const res = await meterReadingService.saveShiftReadings(data);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const submitShiftReadings = async (shiftId: string, readingType: MeterReadingType) => {
    setIsMutating(true);
    try {
      const res = await meterReadingService.submitShiftReadings(shiftId, readingType);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const beginVerification = async (shiftId: string, readingType: MeterReadingType) => {
    setIsMutating(true);
    try {
      const res = await meterReadingService.beginVerification(shiftId, readingType);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const verifyShiftReadings = async (
    shiftId: string,
    readingType: MeterReadingType,
    notes?: string
  ) => {
    setIsMutating(true);
    try {
      const verifierId = authUser?.id || "usr-mgr-01";
      const res = await meterReadingService.verifyShiftReadings(
        shiftId,
        readingType,
        verifierId,
        notes
      );
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  const returnShiftReadings = async (
    shiftId: string,
    readingType: MeterReadingType,
    reason: string
  ) => {
    setIsMutating(true);
    try {
      const res = await meterReadingService.returnShiftReadings(shiftId, readingType, reason);
      await fetchData();
      return res;
    } finally {
      setIsMutating(false);
    }
  };

  return {
    readings,
    filteredAndSortedReadings,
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
    readingTypeFilter,
    setReadingTypeFilter,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch: fetchData,
    saveShiftReadings,
    submitShiftReadings,
    beginVerification,
    verifyShiftReadings,
    returnShiftReadings,
    getStationName,
    getShiftCode,
    getShiftName,
    getUserName,
    getDispensersForStation,
    role,
    currentUserId: authUser?.id,
  };
}
