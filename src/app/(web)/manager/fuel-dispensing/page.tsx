"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FuelDispensingManagementView } from "@/features/fuel-dispensing/components/FuelDispensingManagementView";

export default function ManagerFuelDispensingPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <FuelDispensingManagementView forcedRole="STATION_MANAGER" />
      </AuthGuard>
    </AppShell>
  );
}
