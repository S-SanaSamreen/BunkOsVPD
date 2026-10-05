"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { CreditManagementView } from "@/features/credit";

export default function ManagerCreditPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <CreditManagementView />
      </AuthGuard>
    </AppShell>
  );
}
