import * as React from "react";
import { Gauge, Clock, CheckCheck, RotateCcw } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { MeterReadingSummaryMetrics } from "@/types/meter-reading";
import { UserRole } from "@/types/common";

interface MeterReadingSummaryCardsProps {
  summary: MeterReadingSummaryMetrics;
  isLoading: boolean;
  role: UserRole | null;
}

export function MeterReadingSummaryCards({
  summary,
  isLoading,
  role,
}: MeterReadingSummaryCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-5 rounded-lg border border-border bg-card space-y-3">
            <div className="flex justify-between items-center">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    );
  }

  const isAttendant = role === "PUMP_OPERATOR";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title={isAttendant ? "My Total Readings" : "Total Meter Readings"}
        value={summary.totalReadings}
        secondaryValue={`${summary.openingReadings} Opening · ${summary.closingReadings} Closing`}
        icon={<Gauge className="h-4 w-4" />}
        badge={{
          text: "Nozzle Logs",
          variant: "neutral",
        }}
      />

      <MetricCard
        title="Pending Verification"
        value={summary.pendingVerification}
        secondaryValue="Awaiting manager sign-off"
        icon={<Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
        badge={{
          text: summary.pendingVerification > 0 ? "Pending" : "Up to Date",
          variant: summary.pendingVerification > 0 ? "warning" : "success",
        }}
      />

      <MetricCard
        title="Verified Readings"
        value={summary.verified}
        secondaryValue={`of ${summary.totalReadings} total`}
        icon={<CheckCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        badge={{
          text: "Approved",
          variant: "success",
        }}
      />

      <MetricCard
        title="Returned for Revision"
        value={summary.returned}
        secondaryValue={summary.returned > 0 ? "Requires correction" : "No discrepancies"}
        icon={<RotateCcw className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
        badge={{
          text: summary.returned > 0 ? "Action Required" : "Clean",
          variant: summary.returned > 0 ? "error" : "neutral",
        }}
      />
    </div>
  );
}
