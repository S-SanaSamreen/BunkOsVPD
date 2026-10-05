"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlUsersView } from "@/features/control/components/ControlUsersView";

export default function ControlUsersPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlUsersView />
      </AuthGuard>
    </AppShell>
  );
}
