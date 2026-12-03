"use client";

import * as React from "react";
import {
  FuelReceipt,
  FuelReceiptFormData,
  FuelReceiptDiscrepancyData,
  FuelReceiptVerificationData,
  FuelReceiptFilter,
  FuelReceiptSummaryMetrics,
  FuelReceiptSortField,
  FuelReceiptSortDirection,
} from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelTypeRef } from "@/types/dispenser";
import { FuelSupplier } from "@/types/supplier";
import { ManagedUser } from "@/types/user";
import { UserRole } from "@/types/common";
import { fuelReceiptService } from "../services/fuelReceiptService";
import { stationService } from "@/features/stations/services/stationService";
import { tankService } from "@/features/tanks/services/tankService";
import { supplierService } from "@/features/suppliers/services/supplierService";
import { userService } from "@/features/users/services/userService";
import { useAuth } from "@/lib/auth/AuthContext";

interface UseFuelReceiptsProps {
  forcedRole?: UserRole;
}

export function useFuelReceipts({ forcedRole }: UseFuelReceiptsProps = {}) {
  const { user } = useAuth();
  const activeRole: UserRole = forcedRole || user?.role || "DEALER_OWNER";

  // Role scoping
  const isDealer = activeRole === "DEALER_OWNER" || activeRole === "SUPER_ADMIN";
  const isManager = activeRole === "STATION_MANAGER";
  const isAttendant = activeRole === "PUMP_OPERATOR";

  // Default station for scoped roles
  const userStationId = user?.stationId || "stn-01";
  const defaultStationId = isDealer ? "ALL" : userStationId;

  // State
  const [receipts, setReceipts] = React.useState<FuelReceipt[]>([]);
  const [summary, setSummary] = React.useState<FuelReceiptSummaryMetrics>({
    totalDeliveries: 0,
    totalFuelReceived: 0,
    pendingVerification: 0,
    discrepancyDeliveries: 0,
    verifiedDeliveries: 0,
  });

  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isMutating, setIsMutating] = React.useState<boolean>(false);

  // Filter state
  const [filter, setFilter] = React.useState<FuelReceiptFilter>({
    stationId: defaultStationId,
    supplierId: "ALL",
    fuelTypeId: "ALL",
    status: "ALL",
    search: "",
  });

  // Sort state
  const [sortField, setSortField] = React.useState<FuelReceiptSortField>("deliveryDate");
  const [sortDirection, setSortDirection] = React.useState<FuelReceiptSortDirection>("desc");

  const [allStations, setAllStations] = React.useState<FuelStation[]>([]);
  const [allTanks, setAllTanks] = React.useState<FuelTank[]>([]);
  const [allSuppliers, setAllSuppliers] = React.useState<FuelSupplier[]>([]);
  const [allUsers, setAllUsers] = React.useState<ManagedUser[]>([]);
  const [availableFuelTypes, setAvailableFuelTypes] = React.useState<FuelTypeRef[]>([]);

  React.useEffect(() => {
    let active = true;
    const dealerScope = "dealer-01";
    Promise.all([
      stationService.getStations(),
      supplierService.getSuppliers(dealerScope),
      tankService.getAvailableFuelTypes(),
      userService.getUsers(dealerScope),
    ])
      .then(async ([stationList, supplierList, ftList, userList]) => {
        if (!active) return;
        setAllStations(stationList);
        setAllSuppliers(supplierList);
        setAvailableFuelTypes(ftList);
        setAllUsers(userList);

        const scopedStations = isDealer
          ? stationList
          : stationList.filter((s) => s.id === userStationId);
        const tankLists = await Promise.all(
          scopedStations.map((s) => tankService.getTanks(s.id).catch(() => [] as FuelTank[]))
        );
        if (active) {
          setAllTanks(tankLists.flat());
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isDealer, userStationId]);

  // Lookup data
  const stations: FuelStation[] = React.useMemo(
    () =>
      isDealer
        ? allStations
        : allStations.filter((s) => s.id === userStationId),
    [allStations, isDealer, userStationId]
  );

  const suppliers: FuelSupplier[] = React.useMemo(
    () => allSuppliers.filter((s) => s.status === "Active"),
    [allSuppliers]
  );

  const tanks: FuelTank[] = React.useMemo(() => {
    const stationFilter = filter.stationId && filter.stationId !== "ALL"
      ? filter.stationId
      : undefined;
    let filtered = allTanks.filter(
      (t) => t.status === "Active" && t.operatingStatus === "Open"
    );
    if (stationFilter) {
      filtered = filtered.filter((t) => t.stationId === stationFilter);
    } else if (!isDealer) {
      filtered = filtered.filter((t) => t.stationId === userStationId);
    }
    return filtered;
  }, [allTanks, filter.stationId, isDealer, userStationId]);

  const fuelTypes: FuelTypeRef[] = React.useMemo(
    () =>
      availableFuelTypes.length > 0
        ? availableFuelTypes.filter((ft) => ["ft-ms", "ft-hsd", "ft-xp95"].includes(ft.id))
        : [],
    [availableFuelTypes]
  );

  // Lookup maps
  const stationMap = React.useMemo(() => {
    const map = new Map<string, FuelStation>();
    allStations.forEach((s) => map.set(s.id, s));
    return map;
  }, [allStations]);

  const tankMap = React.useMemo(() => {
    const map = new Map<string, FuelTank>();
    allTanks.forEach((t) => map.set(t.id, t));
    return map;
  }, [allTanks]);

  const supplierMap = React.useMemo(() => {
    const map = new Map<string, FuelSupplier>();
    allSuppliers.forEach((s) => map.set(s.id, s));
    return map;
  }, [allSuppliers]);

  const userMap = React.useMemo(() => {
    const map = new Map<string, ManagedUser>();
    allUsers.forEach((u) => map.set(u.id, u));
    return map;
  }, [allUsers]);

  // Fetch data
  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const effectiveFilter: FuelReceiptFilter = {
        ...filter,
        stationId: isDealer ? filter.stationId : userStationId,
      };
      const [fetchedReceipts, fetchedSummary] = await Promise.all([
        fuelReceiptService.getReceipts(effectiveFilter),
        fuelReceiptService.getSummary(
          isDealer
            ? filter.stationId !== "ALL"
              ? filter.stationId
              : undefined
            : userStationId
        ),
      ]);
      setReceipts(fetchedReceipts);
      setSummary(fetchedSummary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load fuel receipts.");
    } finally {
      setLoading(false);
    }
  }, [filter, isDealer, userStationId]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  // Sorting
  const handleSort = React.useCallback(
    (field: FuelReceiptSortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortField(field);
        setSortDirection("asc");
      }
    },
    [sortField]
  );

  const sortedReceipts = React.useMemo(() => {
    const sorted = [...receipts];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "deliveryNumber":
          cmp = a.deliveryNumber.localeCompare(b.deliveryNumber);
          break;
        case "deliveryDate":
          cmp = new Date(a.deliveryDate).getTime() - new Date(b.deliveryDate).getTime();
          break;
        case "supplierName":
          cmp = a.supplierName.localeCompare(b.supplierName);
          break;
        case "fuelType":
          cmp = a.fuelType.name.localeCompare(b.fuelType.name);
          break;
        case "expectedQuantity":
          cmp = a.expectedQuantity - b.expectedQuantity;
          break;
        case "receivedQuantity":
          cmp = a.receivedQuantity - b.receivedQuantity;
          break;
        case "variance":
          cmp = a.variance - b.variance;
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        case "updatedAt":
          cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        default:
          cmp = 0;
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [receipts, sortField, sortDirection]);

  // Mutations
  const createReceipt = React.useCallback(
    async (data: FuelReceiptFormData) => {
      setIsMutating(true);
      try {
        const result = await fuelReceiptService.createReceipt(
          data,
          user?.id || "user-02"
        );
        await fetchData();
        return result;
      } catch (err) {
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData, user]
  );

  const submitReceipt = React.useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        const result = await fuelReceiptService.submitReceipt(id);
        await fetchData();
        return result;
      } catch (err) {
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData]
  );

  const recordDiscrepancy = React.useCallback(
    async (id: string, data: FuelReceiptDiscrepancyData) => {
      setIsMutating(true);
      try {
        const result = await fuelReceiptService.recordDiscrepancy(id, data);
        await fetchData();
        return result;
      } catch (err) {
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData]
  );

  const verifyReceipt = React.useCallback(
    async (id: string, data: FuelReceiptVerificationData) => {
      setIsMutating(true);
      try {
        const result = await fuelReceiptService.verifyReceipt(
          id,
          data,
          user?.id || "user-02"
        );
        await fetchData();
        return result;
      } catch (err) {
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [fetchData, user]
  );

  // Tanks scoped to a specific station (for form selection)
  const getTanksForStation = React.useCallback(
    (stationId: string) => {
      return allTanks.filter(
        (t) =>
          t.stationId === stationId &&
          t.status === "Active" &&
          t.operatingStatus === "Open"
      );
    },
    [allTanks]
  );

  return {
    receipts: sortedReceipts,
    summary,
    loading,
    error,
    isMutating,
    // Lookups
    stations,
    suppliers,
    tanks,
    fuelTypes,
    stationMap,
    tankMap,
    supplierMap,
    userMap,
    // Role flags
    isDealer,
    isManager,
    isAttendant,
    activeRole,
    userStationId,
    // Filter/sort
    filter,
    setFilter,
    sortField,
    sortDirection,
    handleSort,
    // Actions
    fetchData,
    createReceipt,
    submitReceipt,
    recordDiscrepancy,
    verifyReceipt,
    getTanksForStation,
  };
}
