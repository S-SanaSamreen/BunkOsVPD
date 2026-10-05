"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerPumpAttendantsView } from "@/features/users";

export default function ManagerPumpAttendantsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerPumpAttendantsView />
      </AuthGuard>
    </AppShell>
  );
}
