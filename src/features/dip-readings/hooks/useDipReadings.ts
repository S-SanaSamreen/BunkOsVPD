"use client";

import * as React from "react";
import {
  DipReading,
  DailyDipBatchFormData,
  DipReadingFilter,
  DipReadingSummaryMetrics,
} from "@/types/dip-reading";
import { FuelTank } from "@/types/tank";
import { FuelInventory } from "@/types/inventory";
import { dipReadingService } from "../services/dipReadingService";
import { inventoryService } from "@/features/inventory/services/inventoryService";
import { tankService } from "@/features/tanks/services/tankService";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";

export function useDipReadings() {
  const { user } = useAuth();
  const { currentStation } = useShell();

  const stationId = currentStation?.id || user?.stationId || "stn-01";
  const todayStr = React.useMemo(() => new Date().toISOString().split("T")[0], []);

  const [readings, setReadings] = React.useState<DipReading[]>([]);
  const [inventories, setInventories] = React.useState<FuelInventory[]>([]);
  const [allTanks, setAllTanks] = React.useState<FuelTank[]>([]);
  const [summary, setSummary] = React.useState<DipReadingSummaryMetrics>({
    todayLoggedCount: 0,
    totalTanksCount: 0,
    totalMeasuredVolume: 0,
    netVarianceLitres: 0,
    waterAlertCount: 0,
  });

  const [loading, setLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [filter, setFilter] = React.useState<DipReadingFilter>({
    tankId: "ALL",
    readingType: "ALL",
    varianceStatus: "ALL",
    date: "",
    search: "",
  });

  React.useEffect(() => {
    let active = true;
    tankService
      .getTanks(stationId, { status: "Active" })
      .then((list) => {
        if (active) setAllTanks(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stationId]);

  const stationTanks: FuelTank[] = React.useMemo(
    () => allTanks.filter((t) => t.stationId === stationId && t.status === "Active"),
    [allTanks, stationId]
  );

  const effectiveTankId = React.useMemo(() => {
    if (!filter.tankId || filter.tankId === "ALL") return "ALL";
    return stationTanks.some((t) => t.id === filter.tankId)
      ? filter.tankId
      : "ALL";
  }, [filter.tankId, stationTanks]);

  const inventoryByTankMap = React.useMemo(() => {
    const map = new Map<string, FuelInventory>();
    inventories.forEach((inv) => map.set(inv.tankId, inv));
    return map;
  }, [inventories]);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [readingList, summaryData, invList] = await Promise.all([
        dipReadingService.getDipReadings({
          ...filter,
          tankId: effectiveTankId,
          stationId,
        }),
        dipReadingService.getSummary(stationId, todayStr),
        inventoryService.getInventory({ stationId }),
      ]);
      setReadings(readingList);
      setSummary(summaryData);
      setInventories(invList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load daily dip readings."
      );
    } finally {
      setLoading(false);
    }
  }, [filter, effectiveTankId, stationId, todayStr]);

  React.useEffect(() => {
    let isSubscribed = true;

    const load = async () => {
      try {
        const [readingList, summaryData, invList] = await Promise.all([
          dipReadingService.getDipReadings({
            ...filter,
            tankId: effectiveTankId,
            stationId,
          }),
          dipReadingService.getSummary(stationId, todayStr),
          inventoryService.getInventory({ stationId }),
        ]);

        if (isSubscribed) {
          setReadings(readingList);
          setSummary(summaryData);
          setInventories(invList);
          setError(null);
        }
      } catch (err) {
        if (isSubscribed) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load daily dip readings."
          );
        }
      } finally {
        if (isSubscribed) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      isSubscribed = false;
    };
  }, [filter, effectiveTankId, stationId, todayStr]);

  const submitBatchDipReadings = async (
    payload: Omit<DailyDipBatchFormData, "stationId" | "recordedBy" | "recordedByName">
  ) => {
    setIsMutating(true);
    try {
      const saved = await dipReadingService.submitBatchDipReadings({
        ...payload,
        stationId,
        recordedBy: user?.id || "usr-mgr-01",
        recordedByName: user?.fullName || "Station Manager",
      });
      await fetchData();
      return saved;
    } finally {
      setIsMutating(false);
    }
  };

  return {
    stationId,
    stationName: currentStation?.name || user?.stationName || "Station",
    todayStr,
    readings,
    stationTanks,
    inventoryByTankMap,
    summary,
    loading,
    isMutating,
    error,
    filter: { ...filter, tankId: effectiveTankId },
    setFilter,
    fetchData,
    submitBatchDipReadings,
  };
}
