"use client";

import * as React from "react";
import {
  FuelPrice,
  FuelPriceRevision,
  FuelPriceUpdateItem,
} from "@/types/fuel-price";
import { fuelPriceService } from "../services/fuelPriceService";
import { tankService } from "@/features/tanks/services/tankService";
import { FuelTank } from "@/types/tank";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";

export function useFuelPrices() {
  const { user } = useAuth();
  const { currentStation } = useShell();

  const stationId = currentStation?.id || user?.stationId || "stn-01";

  const [prices, setPrices] = React.useState<FuelPrice[]>([]);
  const [revisions, setRevisions] = React.useState<FuelPriceRevision[]>([]);
  const [stationTanks, setStationTanks] = React.useState<FuelTank[]>([]);
  const [fuelTypeFilter, setFuelTypeFilter] = React.useState<string>("ALL");
  const [loading, setLoading] = React.useState(true);
  const [isMutating, setIsMutating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    tankService
      .getTanks(stationId, { status: "Active" })
      .then((list) => {
        if (active) setStationTanks(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stationId]);

  // Fuel grades actively configured on tanks or prices at this station
  const stationFuelGrades = React.useMemo(() => {
    const map = new Map<string, FuelPrice["fuelType"]>();
    stationTanks
      .filter((t) => t.stationId === stationId && t.status === "Active")
      .forEach((t) => {
        if (!map.has(t.fuelType.id)) {
          map.set(t.fuelType.id, t.fuelType);
        }
      });
    prices.forEach((p) => {
      if (!map.has(p.fuelType.id)) {
        map.set(p.fuelType.id, p.fuelType);
      }
    });
    return Array.from(map.values());
  }, [stationTanks, prices, stationId]);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [priceList, revisionList] = await Promise.all([
        fuelPriceService.getStationFuelPrices(stationId),
        fuelPriceService.getPriceRevisions(stationId, fuelTypeFilter),
      ]);
      setPrices(priceList);
      setRevisions(revisionList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load fuel prices."
      );
    } finally {
      setLoading(false);
    }
  }, [stationId, fuelTypeFilter]);

  React.useEffect(() => {
    let isSubscribed = true;

    const load = async () => {
      try {
        const [priceList, revisionList] = await Promise.all([
          fuelPriceService.getStationFuelPrices(stationId),
          fuelPriceService.getPriceRevisions(stationId, fuelTypeFilter),
        ]);

        if (isSubscribed) {
          setPrices(priceList);
          setRevisions(revisionList);
          setError(null);
        }
      } catch (err) {
        if (isSubscribed) {
          setError(
            err instanceof Error ? err.message : "Failed to load fuel prices."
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
  }, [stationId, fuelTypeFilter]);

  const updateFuelPrices = async (params: {
    effectiveFrom: string;
    reason: string;
    updates: FuelPriceUpdateItem[];
  }) => {
    setIsMutating(true);
    try {
      await fuelPriceService.updateFuelPrices({
        stationId,
        effectiveFrom: params.effectiveFrom,
        reason: params.reason,
        updatedBy: user?.id || "usr-mgr-01",
        updatedByName: user?.fullName || "Station Manager",
        updates: params.updates,
      });
      await fetchData();
    } finally {
      setIsMutating(false);
    }
  };

  return {
    stationId,
    stationName: currentStation?.name || user?.stationName || "Station",
    prices,
    revisions,
    stationFuelGrades,
    fuelTypeFilter,
    setFuelTypeFilter,
    loading,
    isMutating,
    error,
    fetchData,
    updateFuelPrices,
  };
}
