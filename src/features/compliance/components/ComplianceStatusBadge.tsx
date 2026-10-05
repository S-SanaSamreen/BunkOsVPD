import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { ComplianceDocumentStatus } from "@/types/compliance";
import { CheckCircle2, AlertTriangle, XCircle, Clock, Archive } from "lucide-react";

interface ComplianceStatusBadgeProps {
  status: ComplianceDocumentStatus;
  className?: string;
}

export function ComplianceStatusBadge({ status, className }: ComplianceStatusBadgeProps) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="outline" className={`bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800 ${className}`}>
          <CheckCircle2 className="h-3 w-3 mr-1" /> Active
        </Badge>
      );
    case "EXPIRING_SOON":
      return (
        <Badge variant="outline" className={`bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800 ${className}`}>
          <AlertTriangle className="h-3 w-3 mr-1" /> Expiring Soon
        </Badge>
      );
    case "EXPIRED":
      return (
        <Badge variant="outline" className={`bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800 ${className}`}>
          <XCircle className="h-3 w-3 mr-1" /> Expired
        </Badge>
      );
    case "PENDING_RENEWAL":
      return (
        <Badge variant="outline" className={`bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800 ${className}`}>
          <Clock className="h-3 w-3 mr-1" /> Pending
        </Badge>
      );
    case "ARCHIVED":
      return (
        <Badge variant="outline" className={`bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 ${className}`}>
          <Archive className="h-3 w-3 mr-1" /> Archived
        </Badge>
      );
    default:
      return <Badge variant="outline" className={className}>{status}</Badge>;
  }
}
