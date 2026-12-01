"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FuelPriceManagementView } from "@/features/fuel-prices/components/FuelPriceManagementView";

export default function ManagerFuelPricesPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <FuelPriceManagementView />
      </AuthGuard>
    </AppShell>
  );
}
