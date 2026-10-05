"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { FuelReceiptStatus } from "@/types/fuel-receipt";

interface FuelReceiptStatusBadgeProps {
  status: FuelReceiptStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  FuelReceiptStatus,
  { label: string; className: string }
> = {
  Draft: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  },
  Received: {
    label: "Received",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  },
  "Under Verification": {
    label: "Under Verification",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  Verified: {
    label: "Verified",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  Discrepancy: {
    label: "Discrepancy",
    className: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse",
  },
  Returned: {
    label: "Returned",
    className: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 border-orange-200 dark:border-orange-800",
  },
};

export function FuelReceiptStatusBadge({ status, className }: FuelReceiptStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.Draft;
  return (
    <Badge
      variant="outline"
      className={`text-xs font-medium px-2 py-0.5 ${config.className} ${className || ""}`}
    >
      {config.label}
    </Badge>
  );
}
