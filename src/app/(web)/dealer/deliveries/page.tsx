"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FuelReceiptManagementView } from "@/features/fuel-receipts/components/FuelReceiptManagementView";

export default function DealerFuelReceiptsPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <FuelReceiptManagementView forcedRole="DEALER_OWNER" />
      </AuthGuard>
    </AppShell>
  );
}
