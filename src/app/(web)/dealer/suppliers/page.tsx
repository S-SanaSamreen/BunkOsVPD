"use client";

import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { SupplierManagementView } from "@/features/suppliers/components/SupplierManagementView";

export default function DealerSuppliersPage() {
  return (
    <AppShell initialRole="DEALER_OWNER">
      <AuthGuard requiredRole="DEALER_OWNER">
        <SupplierManagementView />
      </AuthGuard>
    </AppShell>
  );
}
