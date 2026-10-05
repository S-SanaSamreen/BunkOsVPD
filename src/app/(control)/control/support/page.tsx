"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlSupportView } from "@/features/control/components/ControlSupportView";

export default function ControlSupportPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlSupportView />
      </AuthGuard>
    </AppShell>
  );
}
