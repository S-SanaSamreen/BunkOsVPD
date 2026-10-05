"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { InventoryManagementView } from "@/features/inventory/components/InventoryManagementView";

export default function ManagerInventoryPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <InventoryManagementView forcedRole="STATION_MANAGER" />
      </AuthGuard>
    </AppShell>
  );
}
