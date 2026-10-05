"use client";

import { AppShell } from "@/components/layout/AppShell";
import { AttendantVerificationView } from "@/features/attendant-verification/components/AttendantVerificationView";

export default function ManagerVerificationPage() {
  return (
    <AppShell>
      <div className="p-4 sm:p-6 md:p-8 w-full max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Attendant Verification</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and verify operational submissions from pump attendants.
          </p>
        </div>
        
        <AttendantVerificationView />
      </div>
    </AppShell>
  );
}
