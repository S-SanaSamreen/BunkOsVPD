"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlSubscriptionsView } from "@/features/control/components/ControlSubscriptionsView";

export default function ControlSubscriptionsPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlSubscriptionsView />
      </AuthGuard>
    </AppShell>
  );
}
