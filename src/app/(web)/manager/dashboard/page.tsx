"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerDashboardView } from "@/features/dashboard/manager/ManagerDashboardView";

export default function ManagerDashboardPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerDashboardView />
      </AuthGuard>
    </AppShell>
  );
}
