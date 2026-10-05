"use client";

import * as React from "react";
import {
  FuelTank,
  TankFormData,
  TankSummaryMetrics,
  TankSortField,
  TankSortDirection,
  FuelTypeRef,
} from "@/types/tank";
import { BunkOSStatus } from "@/types/common";
import { tankService } from "../services/tankService";

export interface UseTanksReturn {
  tanks: FuelTank[];
  filteredAndSortedTanks: FuelTank[];
  summary: TankSummaryMetrics | null;
  fuelTypes: FuelTypeRef[];
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: BunkOSStatus | "ALL";
  setStatusFilter: (s: BunkOSStatus | "ALL") => void;
  fuelTypeFilter: string | "ALL";
  setFuelTypeFilter: (ftId: string | "ALL") => void;
  sortField: TankSortField;
  sortDirection: TankSortDirection;
  handleSort: (field: TankSortField) => void;
  refetch: () => Promise<void>;
  createTank: (data: TankFormData) => Promise<FuelTank>;
  updateTank: (tankId: string, data: TankFormData) => Promise<FuelTank>;
  toggleTankStatus: (tankId: string, newStatus: BunkOSStatus) => Promise<FuelTank>;
}

export function useTanks(stationId: string): UseTanksReturn {
  const [tanks, setTanks] = React.useState<FuelTank[]>([]);
  const [summary, setSummary] = React.useState<TankSummaryMetrics | null>(null);
  const [fuelTypes, setFuelTypes] = React.useState<FuelTypeRef[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Search, Filter & Sort state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<BunkOSStatus | "ALL">("ALL");
  const [fuelTypeFilter, setFuelTypeFilter] = React.useState<string | "ALL">("ALL");
  const [sortField, setSortField] = React.useState<TankSortField>("tankNumber");
  const [sortDirection, setSortDirection] = React.useState<TankSortDirection>("asc");

  React.useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
      if (!stationId) return;
      setIsLoading(true);
      setError(null);
      try {
        const [list, sum, types] = await Promise.all([
          tankService.getTanks(stationId),
          tankService.getTankSummary(stationId),
          tankService.getAvailableFuelTypes(),
        ]);
        if (isSubscribed) {
          setTanks(list);
          setSummary(sum);
          setFuelTypes(types);
        }
      } catch (err) {
        if (isSubscribed) {
          const message = err instanceof Error ? err.message : "Failed to load tanks.";
          setError(message);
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
  }, [stationId]);

  const refetch = React.useCallback(async () => {
    if (!stationId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [list, sum, types] = await Promise.all([
        tankService.getTanks(stationId),
        tankService.getTankSummary(stationId),
        tankService.getAvailableFuelTypes(),
      ]);
      setTanks(list);
      setSummary(sum);
      setFuelTypes(types);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load tanks.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [stationId]);

  const handleSort = React.useCallback((field: TankSortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return field;
      }
      setSortDirection("asc");
      return field;
    });
  }, []);

  const filteredAndSortedTanks = React.useMemo(() => {
    let result = [...tanks];

    // Status filter
    if (statusFilter !== "ALL") {
      result = result.filter((t) => t.status === statusFilter);
    }

    // Fuel Type filter
    if (fuelTypeFilter !== "ALL") {
      result = result.filter((t) => t.fuelType.id === fuelTypeFilter);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.tankNumber.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.fuelType.name.toLowerCase().includes(q) ||
          t.fuelType.code.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "tankNumber":
          comparison = a.tankNumber.localeCompare(b.tankNumber);
          break;
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "capacity":
          comparison = a.capacity - b.capacity;
          break;
        case "fuelType":
          comparison = a.fuelType.code.localeCompare(b.fuelType.code);
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "updatedAt":
        default:
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [tanks, statusFilter, fuelTypeFilter, searchQuery, sortField, sortDirection]);

  const createTank = React.useCallback(
    async (data: TankFormData): Promise<FuelTank> => {
      setIsMutating(true);
      setError(null);
      try {
        const created = await tankService.createTank(stationId, data);
        const [list, sum] = await Promise.all([
          tankService.getTanks(stationId),
          tankService.getTankSummary(stationId),
        ]);
        setTanks(list);
        setSummary(sum);
        return created;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create tank.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const updateTank = React.useCallback(
    async (tankId: string, data: TankFormData): Promise<FuelTank> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await tankService.updateTank(stationId, tankId, data);
        const [list, sum] = await Promise.all([
          tankService.getTanks(stationId),
          tankService.getTankSummary(stationId),
        ]);
        setTanks(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update tank.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const toggleTankStatus = React.useCallback(
    async (tankId: string, newStatus: BunkOSStatus): Promise<FuelTank> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await tankService.updateTankStatus(stationId, tankId, newStatus);
        const [list, sum] = await Promise.all([
          tankService.getTanks(stationId),
          tankService.getTankSummary(stationId),
        ]);
        setTanks(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to change tank status.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  return {
    tanks,
    filteredAndSortedTanks,
    summary,
    fuelTypes,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    fuelTypeFilter,
    setFuelTypeFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createTank,
    updateTank,
    toggleTankStatus,
  };
}
