"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantFuelDispensingView } from "@/features/fuel-dispensing/components/AttendantFuelDispensingView";

export default function AttendantFuelDispensingPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantFuelDispensingView />
      </AuthGuard>
    </AppShell>
  );
}
