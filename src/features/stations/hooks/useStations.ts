"use client";

import * as React from "react";
import {
  FuelStation,
  StationFormData,
  StationSummaryMetrics,
  StationSortField,
  SortDirection,
} from "@/types/station";
import { BunkOSStatus } from "@/types/common";
import { stationService } from "../services/stationService";

export interface UseStationsReturn {
  stations: FuelStation[];
  filteredAndSortedStations: FuelStation[];
  summary: StationSummaryMetrics | null;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: BunkOSStatus | "ALL";
  setStatusFilter: (status: BunkOSStatus | "ALL") => void;
  sortField: StationSortField;
  sortDirection: SortDirection;
  handleSort: (field: StationSortField) => void;
  refetch: () => Promise<void>;
  createStation: (data: StationFormData) => Promise<FuelStation>;
  updateStation: (id: string, data: StationFormData) => Promise<FuelStation>;
  toggleStationStatus: (id: string, newStatus: BunkOSStatus) => Promise<FuelStation>;
}

export function useStations(): UseStationsReturn {
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [summary, setSummary] = React.useState<StationSummaryMetrics | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Filter & Search state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<BunkOSStatus | "ALL">("ALL");

  // Sorting state
  const [sortField, setSortField] = React.useState<StationSortField>("updatedAt");
  const [sortDirection, setSortDirection] = React.useState<SortDirection>("desc");

  React.useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
      try {
        const [list, sum] = await Promise.all([
          stationService.getStations(),
          stationService.getStationSummary(),
        ]);
        if (isSubscribed) {
          setStations(list);
          setSummary(sum);
          setError(null);
        }
      } catch (err) {
        if (isSubscribed) {
          const message = err instanceof Error ? err.message : "Failed to load stations data.";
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
  }, []);

  const refetch = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [list, sum] = await Promise.all([
        stationService.getStations(),
        stationService.getStationSummary(),
      ]);
      setStations(list);
      setSummary(sum);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load stations data.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSort = React.useCallback((field: StationSortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return field;
      }
      setSortDirection("asc");
      return field;
    });
  }, []);

  // Filtered & Sorted computed list
  const filteredAndSortedStations = React.useMemo(() => {
    let result = [...stations];

    // Status filter
    if (statusFilter !== "ALL") {
      result = result.filter((s) => s.status === statusFilter);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.state.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "code":
          comparison = a.code.localeCompare(b.code);
          break;
        case "city":
          comparison = a.city.localeCompare(b.city);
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
  }, [stations, statusFilter, searchQuery, sortField, sortDirection]);

  const createStation = React.useCallback(
    async (data: StationFormData): Promise<FuelStation> => {
      setIsMutating(true);
      setError(null);
      try {
        const created = await stationService.createStation(data);
        const [list, sum] = await Promise.all([
          stationService.getStations(),
          stationService.getStationSummary(),
        ]);
        setStations(list);
        setSummary(sum);
        return created;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create station.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const updateStation = React.useCallback(
    async (id: string, data: StationFormData): Promise<FuelStation> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await stationService.updateStation(id, data);
        const [list, sum] = await Promise.all([
          stationService.getStations(),
          stationService.getStationSummary(),
        ]);
        setStations(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update station.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const toggleStationStatus = React.useCallback(
    async (id: string, newStatus: BunkOSStatus): Promise<FuelStation> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await stationService.updateStationStatus(id, newStatus);
        const [list, sum] = await Promise.all([
          stationService.getStations(),
          stationService.getStationSummary(),
        ]);
        setStations(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to change station status.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  return {
    stations,
    filteredAndSortedStations,
    summary,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    createStation,
    updateStation,
    toggleStationStatus,
  };
}
