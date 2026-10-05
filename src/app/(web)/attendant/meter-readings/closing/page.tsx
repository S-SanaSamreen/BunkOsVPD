"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantClosingReadingsView } from "@/features/meter-readings/components/AttendantClosingReadingsView";

export default function AttendantClosingReadingsPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantClosingReadingsView />
      </AuthGuard>
    </AppShell>
  );
}
