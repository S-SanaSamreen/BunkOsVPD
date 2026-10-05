"use client";

import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { VarianceManagementView } from "@/features/variance-management/components/VarianceManagementView";

export default function ManagerVariancesPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Variance Management</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Identify, investigate, and resolve operational variances.
            </p>
          </div>
          
          <VarianceManagementView />
        </div>
      </AuthGuard>
    </AppShell>
  );
}
