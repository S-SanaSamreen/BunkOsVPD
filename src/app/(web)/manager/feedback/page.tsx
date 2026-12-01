"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { CustomerFeedbackView } from "@/features/feedback/components/CustomerFeedbackView";

export default function ManagerFeedbackPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <CustomerFeedbackView />
      </AuthGuard>
    </AppShell>
  );
}
