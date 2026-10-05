"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ComplianceManagementView } from "@/features/compliance";

export default function ManagerCompliancePage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ComplianceManagementView />
      </AuthGuard>
    </AppShell>
  );
}
