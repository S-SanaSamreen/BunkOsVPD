"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantOpeningReadingsView } from "@/features/meter-readings/components/AttendantOpeningReadingsView";

export default function AttendantMeterReadingsPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantOpeningReadingsView />
      </AuthGuard>
    </AppShell>
  );
}
