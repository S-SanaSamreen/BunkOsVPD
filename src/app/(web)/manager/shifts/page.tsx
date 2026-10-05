"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ShiftManagementView } from "@/features/shifts/components/ShiftManagementView";

export default function ManagerShiftsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ShiftManagementView />
      </AuthGuard>
    </AppShell>
  );
}
