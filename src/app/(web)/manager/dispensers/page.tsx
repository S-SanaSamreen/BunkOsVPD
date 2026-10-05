"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ManagerDispenserView } from "@/features/dispensers";

export default function ManagerDispensersPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <ManagerDispenserView />
      </AuthGuard>
    </AppShell>
  );
}
