"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ShiftReconciliationView } from "@/features/shift-reconciliation/ShiftReconciliationView";

export default function ManagerShiftReconciliationPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto">
          <ShiftReconciliationView stationId="stn-01" />
        </div>
      </AuthGuard>
    </AppShell>
  );
}
