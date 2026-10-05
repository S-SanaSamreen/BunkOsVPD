"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FuelReceiptManagementView } from "@/features/fuel-receipts/components/FuelReceiptManagementView";

export default function ManagerFuelReceiptsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <FuelReceiptManagementView forcedRole="STATION_MANAGER" />
      </AuthGuard>
    </AppShell>
  );
}
