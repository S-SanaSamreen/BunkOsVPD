"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ControlFeatureConfigView } from "@/features/control/components/ControlFeatureConfigView";

export default function ControlFeatureConfigurationPage() {
  return (
    <AppShell initialRole="SUPER_ADMIN" initialPlane="CONTROL">
      <AuthGuard requiredPlane="CONTROL">
        <ControlFeatureConfigView />
      </AuthGuard>
    </AppShell>
  );
}
