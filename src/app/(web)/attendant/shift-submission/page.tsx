"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantShiftSubmissionView } from "@/features/shifts/components/AttendantShiftSubmissionView";

export default function AttendantShiftSubmissionPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantShiftSubmissionView />
      </AuthGuard>
    </AppShell>
  );
}
