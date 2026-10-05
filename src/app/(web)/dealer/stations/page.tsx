"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { StationManagementView } from "@/features/stations/components/StationManagementView";

export default function DealerStationsPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <StationManagementView />
      </AuthGuard>
    </AppShell>
  );
}
