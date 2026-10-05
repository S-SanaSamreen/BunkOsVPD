"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ShiftManagementView } from "@/features/shifts/components/ShiftManagementView";

export default function DealerShiftsPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <ShiftManagementView />
      </AuthGuard>
    </AppShell>
  );
}
