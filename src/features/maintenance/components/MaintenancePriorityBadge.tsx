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
        <Badge variant="outline" className={`bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 ${className}`}>
          <ArrowDown className="h-3 w-3 mr-1" /> Low
        </Badge>
      );
    case "MEDIUM":
      return (
        <Badge variant="outline" className={`bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800 ${className}`}>
          <ArrowUp className="h-3 w-3 mr-1" /> Medium
        </Badge>
      );
    case "HIGH":
      return (
        <Badge variant="outline" className={`bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800 ${className}`}>
          <AlertTriangle className="h-3 w-3 mr-1" /> High
        </Badge>
      );
    case "CRITICAL":
      return (
        <Badge variant="outline" className={`bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800 animate-pulse ${className}`}>
          <Zap className="h-3 w-3 mr-1" /> Critical
        </Badge>
      );
    default:
      return <Badge variant="outline" className={className}>{priority}</Badge>;
  }
}
