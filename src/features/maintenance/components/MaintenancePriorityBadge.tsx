import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { MaintenancePriority } from "@/types/maintenance";
import { AlertTriangle, ArrowDown, ArrowUp, Zap } from "lucide-react";

interface MaintenancePriorityBadgeProps {
  priority: MaintenancePriority;
  className?: string;
}

export function MaintenancePriorityBadge({ priority, className }: MaintenancePriorityBadgeProps) {
  switch (priority) {
    case "LOW":
      return (
        <Badge variant="outline" className={`!bg-slate-100 !text-slate-800 !border-slate-300 whitespace-nowrap ${className ?? ""}`}>
          <ArrowDown className="h-3 w-3 mr-1" /> Low
        </Badge>
      );
    case "MEDIUM":
      return (
        <Badge variant="outline" className={`!bg-blue-50 !text-blue-800 !border-blue-300 whitespace-nowrap ${className ?? ""}`}>
          <ArrowUp className="h-3 w-3 mr-1" /> Medium
        </Badge>
      );
    case "HIGH":
      return (
        <Badge variant="outline" className={`!bg-amber-50 !text-amber-800 !border-amber-300 whitespace-nowrap ${className ?? ""}`}>
          <AlertTriangle className="h-3 w-3 mr-1" /> High
        </Badge>
      );
    case "CRITICAL":
      return (
        <Badge variant="outline" className={`!bg-rose-50 !text-rose-800 !border-rose-300 whitespace-nowrap animate-pulse ${className ?? ""}`}>
          <Zap className="h-3 w-3 mr-1" /> Critical
        </Badge>
      );
    default:
      return <Badge variant="outline" className={className}>{priority}</Badge>;
  }
}
