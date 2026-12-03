"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantShiftWorkView } from "@/features/meter-readings/components/AttendantShiftWorkView";

export default function AttendantMeterReadingsPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantShiftWorkView />
      </AuthGuard>
    </AppShell>
  );
}
