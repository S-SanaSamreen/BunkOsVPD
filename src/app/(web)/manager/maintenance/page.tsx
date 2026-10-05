"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { MaintenanceManagementView } from "@/features/maintenance";

export default function ManagerMaintenancePage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <MaintenanceManagementView />
      </AuthGuard>
    </AppShell>
  );
}
