import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { ReconciliationStatus } from "@/types/sales";
import { Clock, FileEdit, RotateCcw, ShieldCheck } from "lucide-react";

interface ReconciliationStatusBadgeProps {
  status: ReconciliationStatus;
  className?: string;
}

export function ReconciliationStatusBadge({
  status,
  className,
}: ReconciliationStatusBadgeProps) {
  switch (status) {
    case "Draft":
      return (
        <Badge
          variant="outline"
          className={`border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300 gap-1.5 font-medium ${className}`}
        >
          <FileEdit className="h-3 w-3" />
          Draft
        </Badge>
      );

    case "Submitted":
      return (
        <Badge
          variant="outline"
          className={`border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 gap-1.5 font-medium ${className}`}
        >
          <Clock className="h-3 w-3" />
          Submitted
        </Badge>
      );

    case "Under Reconciliation":
      return (
        <Badge
          variant="outline"
          className={`border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 gap-1.5 font-medium ${className}`}
        >
          <Clock className="h-3 w-3" />
          Under Reconciliation
        </Badge>
      );

    case "Reconciled":
      return (
        <Badge
          variant="outline"
          className={`border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 gap-1.5 font-medium ${className}`}
        >
          <ShieldCheck className="h-3 w-3" />
          Reconciled
        </Badge>
      );

    case "Returned":
      return (
        <Badge
          variant="outline"
          className={`border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 gap-1.5 font-medium ${className}`}
        >
          <RotateCcw className="h-3 w-3" />
          Returned
        </Badge>
      );

    default:
      return (
        <Badge variant="outline" className={className}>
          {status}
        </Badge>
      );
  }
}
