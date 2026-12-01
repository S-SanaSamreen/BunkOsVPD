"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantLubricantsView } from "@/features/lubricants/components/AttendantLubricantsView";

export default function AttendantLubricantsPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantLubricantsView />
      </AuthGuard>
    </AppShell>
  );
}
