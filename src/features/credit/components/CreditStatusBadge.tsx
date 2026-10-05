import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { CreditCustomerStatus } from "@/types/credit";
import { CheckCircle2, XCircle, Ban } from "lucide-react";

interface CreditStatusBadgeProps {
  status: CreditCustomerStatus;
  className?: string;
}

export function CreditStatusBadge({ status, className }: CreditStatusBadgeProps) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="outline" className={`bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800 ${className}`}>
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Active
        </Badge>
      );
    case "SUSPENDED":
      return (
        <Badge variant="outline" className={`bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800 ${className}`}>
          <Ban className="h-3 w-3 mr-1" />
          Suspended
        </Badge>
      );
    case "CLOSED":
      return (
        <Badge variant="outline" className={`bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 ${className}`}>
          <XCircle className="h-3 w-3 mr-1" />
          Closed
        </Badge>
      );
    default:
      return <Badge variant="outline" className={className}>{status}</Badge>;
  }
}
