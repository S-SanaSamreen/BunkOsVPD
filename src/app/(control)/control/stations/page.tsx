"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlStationsView } from "@/features/control/components/ControlStationsView";

export default function ControlStationsPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlStationsView />
      </AuthGuard>
    </AppShell>
  );
}
