"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AttendantSalesView } from "@/features/sales/components/AttendantSalesView";

export default function AttendantSalesPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <AttendantSalesView />
      </AuthGuard>
    </AppShell>
  );
}
