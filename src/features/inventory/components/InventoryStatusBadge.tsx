import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { StockStatus } from "@/types/inventory";
import { CheckCircle2, AlertTriangle, AlertOctagon, Ban } from "lucide-react";

interface InventoryStatusBadgeProps {
  status: StockStatus;
  className?: string;
  showIcon?: boolean;
}

export function InventoryStatusBadge({
  status,
  className,
  showIcon = true,
}: InventoryStatusBadgeProps) {
  switch (status) {
    case "Normal":
      return (
        <Badge
          variant="outline"
          className={`border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium ${className || ""}`}
        >
          {showIcon && <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-500" />}
          Normal
        </Badge>
      );
    case "Low":
      return (
        <Badge
          variant="outline"
          className={`border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium ${className || ""}`}
        >
          {showIcon && <AlertTriangle className="h-3 w-3 mr-1 text-amber-500" />}
          Low Stock
        </Badge>
      );
    case "Critical":
      return (
        <Badge
          variant="outline"
          className={`border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold animate-pulse ${className || ""}`}
        >
          {showIcon && <AlertOctagon className="h-3 w-3 mr-1 text-rose-500" />}
          Critical Stock
        </Badge>
      );
    case "Unavailable":
      return (
        <Badge
          variant="outline"
          className={`border-slate-500/30 bg-slate-500/10 text-slate-500 dark:text-slate-400 font-medium ${className || ""}`}
        >
          {showIcon && <Ban className="h-3 w-3 mr-1 text-slate-500" />}
          Unavailable
        </Badge>
      );
  }
}
