"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlOrganizationsView } from "@/features/control/components/ControlOrganizationsView";

export default function ControlOrganizationsPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlOrganizationsView />
      </AuthGuard>
    </AppShell>
  );
}
