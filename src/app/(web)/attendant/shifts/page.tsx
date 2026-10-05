"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { MyShiftView } from "@/features/shifts/components/MyShiftView";

export default function AttendantShiftsPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <MyShiftView />
      </AuthGuard>
    </AppShell>
  );
}
