"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { PumpAttendantVerificationStatusView } from "@/features/attendant-verification/components/PumpAttendantVerificationStatusView";

export default function AttendantVerificationPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <PumpAttendantVerificationStatusView />
      </AuthGuard>
    </AppShell>
  );
}
