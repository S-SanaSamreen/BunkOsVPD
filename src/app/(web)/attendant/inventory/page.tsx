"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { InventoryManagementView } from "@/features/inventory/components/InventoryManagementView";

export default function AttendantInventoryPage() {
  return (
    <AppShell initialRole="PUMP_OPERATOR">
      <AuthGuard requiredRole="PUMP_OPERATOR">
        <InventoryManagementView forcedRole="PUMP_OPERATOR" />
      </AuthGuard>
    </AppShell>
  );
}
