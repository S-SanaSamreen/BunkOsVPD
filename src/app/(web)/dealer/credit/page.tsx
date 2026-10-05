"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { CreditManagementView } from "@/features/credit";

export default function DealerCreditPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <CreditManagementView />
      </AuthGuard>
    </AppShell>
  );
}
