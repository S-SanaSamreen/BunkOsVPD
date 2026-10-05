"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DealerDashboardView } from "@/features/dashboard/dealer/DealerDashboardView";

export default function DealerDashboardPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <DealerDashboardView />
      </AuthGuard>
    </AppShell>
  );
}
