import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { FuelDispensingStatus } from "@/types/fuel-dispensing";
import { Clock, FileEdit, ShieldCheck } from "lucide-react";

interface FuelDispensingStatusBadgeProps {
  status: FuelDispensingStatus;
  className?: string;
}

export function FuelDispensingStatusBadge({
  status,
  className,
}: FuelDispensingStatusBadgeProps) {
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

    case "Under Review":
      return (
        <Badge
          variant="outline"
          className={`border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 gap-1.5 font-medium ${className}`}
        >
          <Clock className="h-3 w-3" />
          Under Review
        </Badge>
      );

    case "Reviewed":
      return (
        <Badge
          variant="outline"
          className={`border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 gap-1.5 font-medium ${className}`}
        >
          <ShieldCheck className="h-3 w-3" />
          Reviewed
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
