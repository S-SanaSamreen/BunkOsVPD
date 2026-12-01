"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerLubricantsView } from "@/features/lubricants/components/ManagerLubricantsView";

export default function ManagerLubricantsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerLubricantsView />
      </AuthGuard>
    </AppShell>
  );
}
