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
        <Badge variant="outline" className={`!bg-rose-50 !text-rose-800 !border-rose-300 whitespace-nowrap ${className ?? ""}`}>
          <AlertCircle className="h-3 w-3 mr-1" /> Reported
        </Badge>
      );
    case "ASSIGNED":
      return (
        <Badge variant="outline" className={`!bg-amber-50 !text-amber-800 !border-amber-300 whitespace-nowrap ${className ?? ""}`}>
          <UserCheck className="h-3 w-3 mr-1" /> Assigned
        </Badge>
      );
    case "IN_PROGRESS":
      return (
        <Badge variant="outline" className={`!bg-blue-50 !text-blue-800 !border-blue-300 whitespace-nowrap ${className ?? ""}`}>
          <Wrench className="h-3 w-3 mr-1" /> In Progress
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge variant="outline" className={`!bg-indigo-50 !text-indigo-800 !border-indigo-300 whitespace-nowrap ${className ?? ""}`}>
          <CheckCircle2 className="h-3 w-3 mr-1" /> Completed
        </Badge>
      );
    case "VERIFIED":
      return (
        <Badge variant="outline" className={`!bg-emerald-50 !text-emerald-800 !border-emerald-300 whitespace-nowrap ${className ?? ""}`}>
          <ShieldCheck className="h-3 w-3 mr-1" /> Verified
        </Badge>
      );
    case "CLOSED":
      return (
        <Badge variant="outline" className={`!bg-slate-100 !text-slate-800 !border-slate-300 whitespace-nowrap ${className ?? ""}`}>
          <CheckSquare className="h-3 w-3 mr-1" /> Closed
        </Badge>
      );
    default:
      return <Badge variant="outline" className={className}>{status}</Badge>;
  }
}
