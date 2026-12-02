"use client";

import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DailyWorkReportsView } from "@/features/daily-work-reports/components/DailyWorkReportsView";

export default function ManagerDailyWorkReportsPage() {
  return (
    <AppShell initialRole="STATION_MANAGER">
      <AuthGuard requiredRole="STATION_MANAGER">
        <div className="w-full max-w-7xl mx-auto">
          <DailyWorkReportsView />
        </div>
      </AuthGuard>
    </AppShell>
  );
}
