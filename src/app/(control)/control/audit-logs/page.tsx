"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlAuditLogsView } from "@/features/control/components/ControlAuditLogsView";

export default function ControlAuditLogsPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlAuditLogsView />
      </AuthGuard>
    </AppShell>
  );
}
