import * as React from "react";
import { BunkOSStatus } from "@/types/common";
import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: BunkOSStatus;
  pulse?: boolean;
  className?: string;
}

const statusDotColors: Record<BunkOSStatus, string> = {
  Active: "bg-emerald-500",
  Inactive: "bg-slate-400",
  Pending: "bg-amber-500",
  Approved: "bg-teal-600",
  Rejected: "bg-rose-500",
  Completed: "bg-blue-600",
  Failed: "bg-red-600",
  Warning: "bg-amber-600",
  Expired: "bg-slate-500",
  Overdue: "bg-rose-700",
  "In Progress": "bg-sky-500",
};

export function StatusDot({ status, pulse = false, className }: StatusDotProps) {
  const dotColor = statusDotColors[status] || "bg-slate-400";

  return (
    <span className={cn("relative flex h-2 w-2", className)}>
      {pulse && (
        <span
          className={cn(
            "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
            dotColor
          )}
        />
      )}
      <span className={cn("relative inline-flex rounded-full h-2 w-2", dotColor)} />
    </span>
  );
}
