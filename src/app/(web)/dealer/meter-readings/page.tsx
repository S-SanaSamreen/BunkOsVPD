"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { MeterReadingManagementView } from "@/features/meter-readings/components/MeterReadingManagementView";

export default function DealerMeterReadingsPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <MeterReadingManagementView forcedRole="DEALER_OWNER" />
      </AuthGuard>
    </AppShell>
  );
}
