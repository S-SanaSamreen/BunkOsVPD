"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { MeterReadingManagementView } from "@/features/meter-readings/components/MeterReadingManagementView";

export default function ManagerMeterReadingsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <MeterReadingManagementView forcedRole="STATION_MANAGER" />
      </AuthGuard>
    </AppShell>
  );
}
