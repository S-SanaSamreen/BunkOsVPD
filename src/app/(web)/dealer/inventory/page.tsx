"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { InventoryManagementView } from "@/features/inventory/components/InventoryManagementView";

export default function DealerInventoryPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <InventoryManagementView forcedRole="DEALER_OWNER" />
      </AuthGuard>
    </AppShell>
  );
}
