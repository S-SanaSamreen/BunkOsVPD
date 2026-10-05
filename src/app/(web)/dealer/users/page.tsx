"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { UserManagementView } from "@/features/users/components/UserManagementView";

export default function DealerUsersPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <UserManagementView />
      </AuthGuard>
    </AppShell>
  );
}
