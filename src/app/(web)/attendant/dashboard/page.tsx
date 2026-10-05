"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantDashboardView } from "@/features/dashboard/attendant/AttendantDashboardView";

export default function AttendantDashboardPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantDashboardView />
      </AuthGuard>
    </AppShell>
  );
}
