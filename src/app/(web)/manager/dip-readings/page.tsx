"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DipReadingManagementView } from "@/features/dip-readings/components/DipReadingManagementView";

export default function ManagerDipReadingsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <DipReadingManagementView />
      </AuthGuard>
    </AppShell>
  );
}
