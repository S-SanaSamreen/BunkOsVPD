"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlDashboardView } from "@/features/control/components/ControlDashboardView";

export default function ControlDashboardPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlDashboardView />
      </AuthGuard>
    </AppShell>
  );
}
