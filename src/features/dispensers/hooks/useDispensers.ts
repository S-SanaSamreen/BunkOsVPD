"use client";

import * as React from "react";
import {
  FuelDispenser,
  FuelNozzle,
  DispenserFormData,
  NozzleFormData,
  DispenserSummaryMetrics,
  FuelTypeRef,
} from "@/types/dispenser";
import { BunkOSStatus } from "@/types/common";
import { dispenserService } from "../services/dispenserService";

export interface UseDispensersReturn {
  dispensers: FuelDispenser[];
  filteredDispensers: FuelDispenser[];
  summary: DispenserSummaryMetrics | null;
  fuelTypes: FuelTypeRef[];
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: BunkOSStatus | "ALL";
  setStatusFilter: (s: BunkOSStatus | "ALL") => void;
  refetch: () => Promise<void>;
  createDispenser: (data: DispenserFormData) => Promise<FuelDispenser>;
  updateDispenser: (dispenserId: string, data: DispenserFormData) => Promise<FuelDispenser>;
  toggleDispenserStatus: (dispenserId: string, newStatus: BunkOSStatus) => Promise<FuelDispenser>;
  addNozzle: (dispenserId: string, data: NozzleFormData) => Promise<FuelNozzle>;
  updateNozzle: (dispenserId: string, nozzleId: string, data: NozzleFormData) => Promise<FuelNozzle>;
  toggleNozzleStatus: (dispenserId: string, nozzleId: string, newStatus: BunkOSStatus) => Promise<FuelNozzle>;
}

export function useDispensers(stationId: string): UseDispensersReturn {
  const [dispensers, setDispensers] = React.useState<FuelDispenser[]>([]);
  const [summary, setSummary] = React.useState<DispenserSummaryMetrics | null>(null);
  const [fuelTypes, setFuelTypes] = React.useState<FuelTypeRef[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<BunkOSStatus | "ALL">("ALL");

  React.useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
      if (!stationId) return;
      setIsLoading(true);
      setError(null);
      try {
        const [list, sum, types] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
          dispenserService.getAvailableFuelTypes(),
        ]);
        if (isSubscribed) {
          setDispensers(list);
          setSummary(sum);
          setFuelTypes(types);
        }
      } catch (err) {
        if (isSubscribed) {
          const message = err instanceof Error ? err.message : "Failed to load dispensers.";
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
        dispenserService.getDispensers(stationId),
        dispenserService.getDispenserSummary(stationId),
        dispenserService.getAvailableFuelTypes(),
      ]);
      setDispensers(list);
      setSummary(sum);
      setFuelTypes(types);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load dispensers.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [stationId]);

  const filteredDispensers = React.useMemo(() => {
    let result = [...dispensers];

    if (statusFilter !== "ALL") {
      result = result.filter((d) => d.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (d) =>
          d.dispenserNumber.toLowerCase().includes(q) ||
          d.name.toLowerCase().includes(q) ||
          d.makeModel?.toLowerCase().includes(q) ||
          d.nozzles.some(
            (nz) =>
              nz.nozzleNumber.toLowerCase().includes(q) ||
              nz.fuelType.name.toLowerCase().includes(q) ||
              nz.fuelType.code.toLowerCase().includes(q)
          )
      );
    }

    return result;
  }, [dispensers, statusFilter, searchQuery]);

  const createDispenser = React.useCallback(
    async (data: DispenserFormData): Promise<FuelDispenser> => {
      setIsMutating(true);
      setError(null);
      try {
        const created = await dispenserService.createDispenser(stationId, data);
        const [list, sum] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
        ]);
        setDispensers(list);
        setSummary(sum);
        return created;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create dispenser.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const updateDispenser = React.useCallback(
    async (dispenserId: string, data: DispenserFormData): Promise<FuelDispenser> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await dispenserService.updateDispenser(stationId, dispenserId, data);
        const [list, sum] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
        ]);
        setDispensers(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update dispenser.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const toggleDispenserStatus = React.useCallback(
    async (dispenserId: string, newStatus: BunkOSStatus): Promise<FuelDispenser> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await dispenserService.updateDispenserStatus(stationId, dispenserId, newStatus);
        const [list, sum] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
        ]);
        setDispensers(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to change dispenser status.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const addNozzle = React.useCallback(
    async (dispenserId: string, data: NozzleFormData): Promise<FuelNozzle> => {
      setIsMutating(true);
      setError(null);
      try {
        const created = await dispenserService.addNozzle(stationId, dispenserId, data);
        const [list, sum] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
        ]);
        setDispensers(list);
        setSummary(sum);
        return created;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to add nozzle.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const updateNozzle = React.useCallback(
    async (dispenserId: string, nozzleId: string, data: NozzleFormData): Promise<FuelNozzle> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await dispenserService.updateNozzle(stationId, dispenserId, nozzleId, data);
        const [list, sum] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
        ]);
        setDispensers(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update nozzle.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  const toggleNozzleStatus = React.useCallback(
    async (dispenserId: string, nozzleId: string, newStatus: BunkOSStatus): Promise<FuelNozzle> => {
      setIsMutating(true);
      setError(null);
      try {
        const updated = await dispenserService.updateNozzleStatus(stationId, dispenserId, nozzleId, newStatus);
        const [list, sum] = await Promise.all([
          dispenserService.getDispensers(stationId),
          dispenserService.getDispenserSummary(stationId),
        ]);
        setDispensers(list);
        setSummary(sum);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update nozzle status.";
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [stationId]
  );

  return {
    dispensers,
    filteredDispensers,
    summary,
    fuelTypes,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    refetch,
    createDispenser,
    updateDispenser,
    toggleDispenserStatus,
    addNozzle,
    updateNozzle,
    toggleNozzleStatus,
  };
}
