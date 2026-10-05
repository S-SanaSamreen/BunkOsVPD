"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { SalesManagementView } from "@/features/sales/components/SalesManagementView";

export default function ManagerSalesPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <SalesManagementView forcedRole="STATION_MANAGER" />
      </AuthGuard>
    </AppShell>
  );
}
