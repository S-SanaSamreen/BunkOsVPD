"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ComplianceManagementView } from "@/features/compliance";

export default function DealerCompliancePage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <ComplianceManagementView />
      </AuthGuard>
    </AppShell>
  );
}
