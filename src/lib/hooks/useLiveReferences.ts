"use client";

import * as React from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { apiFetch } from "@/lib/api/client";
import { stationService } from "@/features/stations/services/stationService";
import { userService } from "@/features/users/services/userService";
import { supplierService } from "@/features/suppliers/services/supplierService";
import type { FuelStation } from "@/types/station";
import type { FuelTank } from "@/types/tank";
import type { FuelSupplier } from "@/types/supplier";
import type { ManagedUser } from "@/types/user";
import type { FuelTypeRef } from "@/types/dispenser";

export function useLiveReferences(options: { tanks?: boolean; users?: boolean; suppliers?: boolean; fuelTypes?: boolean } = {}) {
  const { user } = useAuth();
  const { tanks: needTanks, users: needUsers, suppliers: needSuppliers, fuelTypes: needFuelTypes } = options;
  const [stations, setStations] = React.useState<FuelStation[]>([]);
  const [tanks, setTanks] = React.useState<FuelTank[]>([]);
  const [users, setUsers] = React.useState<ManagedUser[]>([]);
  const [suppliers, setSuppliers] = React.useState<FuelSupplier[]>([]);
  const [fuelTypes, setFuelTypes] = React.useState<FuelTypeRef[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    setStations([]);
    setTanks([]);
    setUsers([]);
    setSuppliers([]);
    setFuelTypes([]);
    setError(null);
    if (!user?.id) return;
    const tasks: Promise<unknown>[] = [
      stationService.getStations().then(rows => { if (active) setStations(rows); }),
    ];
    if (needTanks) tasks.push(apiFetch<FuelTank[]>("/tanks").then(rows => {
      if (active) setTanks(rows.filter(row => Boolean(row.fuelType)));
    }));
    if (needFuelTypes) tasks.push(apiFetch<FuelTypeRef[]>("/tanks/fuel-types").then(rows => { if (active) setFuelTypes(rows); }));
    if (needUsers && user.dealerId) tasks.push(userService.getUsers(user.dealerId).then(rows => { if (active) setUsers(rows); }));
    if (needSuppliers && user.dealerId) tasks.push(supplierService.getSuppliers(user.dealerId).then(rows => { if (active) setSuppliers(rows); }));
    void Promise.allSettled(tasks).then(results => {
      if (active && results.some(result => result.status === "rejected")) setError("Some reference information could not be loaded.");
    });
    return () => { active = false; };
  }, [user?.id, user?.dealerId, needTanks, needUsers, needSuppliers, needFuelTypes]);
  return { stations, tanks, users, suppliers, fuelTypes, error };
}
