"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { FuelDispensingManagementView } from "@/features/fuel-dispensing/components/FuelDispensingManagementView";

export default function DealerFuelDispensingPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <FuelDispensingManagementView forcedRole="DEALER_OWNER" />
      </AuthGuard>
    </AppShell>
  );
}
