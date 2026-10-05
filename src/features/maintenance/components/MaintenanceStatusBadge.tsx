import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { MaintenanceStatus } from "@/types/maintenance";
import { AlertCircle, UserCheck, Wrench, CheckCircle2, ShieldCheck, CheckSquare } from "lucide-react";

interface MaintenanceStatusBadgeProps {
  status: MaintenanceStatus;
  className?: string;
}

export function MaintenanceStatusBadge({ status, className }: MaintenanceStatusBadgeProps) {
  switch (status) {
    case "REPORTED":
      return (
        <Badge variant="outline" className={`bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800 ${className}`}>
          <AlertCircle className="h-3 w-3 mr-1" /> Reported
        </Badge>
      );
    case "ASSIGNED":
      return (
        <Badge variant="outline" className={`bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800 ${className}`}>
          <UserCheck className="h-3 w-3 mr-1" /> Assigned
        </Badge>
      );
    case "IN_PROGRESS":
      return (
        <Badge variant="outline" className={`bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800 ${className}`}>
          <Wrench className="h-3 w-3 mr-1" /> In Progress
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge variant="outline" className={`bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-400 dark:border-indigo-800 ${className}`}>
          <CheckCircle2 className="h-3 w-3 mr-1" /> Completed
        </Badge>
      );
    case "VERIFIED":
      return (
        <Badge variant="outline" className={`bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800 ${className}`}>
          <ShieldCheck className="h-3 w-3 mr-1" /> Verified
        </Badge>
      );
    case "CLOSED":
      return (
        <Badge variant="outline" className={`bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 ${className}`}>
          <CheckSquare className="h-3 w-3 mr-1" /> Closed
        </Badge>
      );
    default:
      return <Badge variant="outline" className={className}>{status}</Badge>;
  }
}
