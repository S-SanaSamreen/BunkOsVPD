import * as React from "react";
import { IndianRupee, Clock, CheckCheck, AlertTriangle } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { Skeleton } from "@/components/ui/skeleton";
import { SalesSummaryMetrics } from "@/types/sales";
import { UserRole } from "@/types/common";

interface SalesSummaryCardsProps {
  summary: SalesSummaryMetrics;
  isLoading: boolean;
  role: UserRole | null;
}

export function SalesSummaryCards({
  summary,
  isLoading,
  role,
}: SalesSummaryCardsProps) {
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

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const isAttendant = role === "PUMP_OPERATOR";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title={isAttendant ? "My Shift Sales" : "Total Expected Sales"}
        value={formatCurrency(summary.totalSalesAmount)}
        secondaryValue={`${formatCurrency(summary.totalCollectedAmount)} Collected`}
        icon={<IndianRupee className="h-4 w-4 text-primary" />}
        badge={{
          text: "Fuel Sales",
          variant: "neutral",
        }}
      />

      <MetricCard
        title="Pending Reconciliation"
        value={summary.pendingReconciliation}
        secondaryValue="Awaiting manager sign-off"
        icon={<Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
        badge={{
          text: summary.pendingReconciliation > 0 ? "Pending" : "Up to Date",
          variant: summary.pendingReconciliation > 0 ? "warning" : "success",
        }}
      />

      <MetricCard
        title="Reconciled Shifts"
        value={summary.reconciled}
        secondaryValue="Balanced & Verified"
        icon={<CheckCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        badge={{
          text: "Approved",
          variant: "success",
        }}
      />

      <MetricCard
        title="Discrepancies / Variance"
        value={summary.varianceCases}
        secondaryValue={
          summary.totalVariance !== 0
            ? `Net variance: ${formatCurrency(summary.totalVariance)}`
            : "No net variance"
        }
        icon={<AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
        badge={{
          text: summary.varianceCases > 0 ? "Needs Review" : "Balanced",
          variant: summary.varianceCases > 0 ? "error" : "success",
        }}
      />
    </div>
  );
}
