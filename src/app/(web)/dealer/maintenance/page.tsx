"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { MaintenanceManagementView } from "@/features/maintenance";

export default function DealerMaintenancePage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <MaintenanceManagementView />
      </AuthGuard>
    </AppShell>
  );
}
