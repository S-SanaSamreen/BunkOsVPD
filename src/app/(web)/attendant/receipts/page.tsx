"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FuelReceiptManagementView } from "@/features/fuel-receipts/components/FuelReceiptManagementView";

export default function AttendantFuelReceiptsPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <FuelReceiptManagementView forcedRole="PUMP_OPERATOR" />
      </AuthGuard>
    </AppShell>
  );
}
