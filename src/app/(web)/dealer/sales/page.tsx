"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { SalesManagementView } from "@/features/sales/components/SalesManagementView";

export default function DealerSalesPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <SalesManagementView forcedRole="DEALER_OWNER" />
      </AuthGuard>
    </AppShell>
  );
}
