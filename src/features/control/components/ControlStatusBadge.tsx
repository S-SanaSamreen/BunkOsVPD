import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, AlertTriangle, XCircle, ShieldAlert } from "lucide-react";
import { OrganizationStatus, SubscriptionStatus, SupportPriority, SupportStatus } from "@/types/control";

interface ControlStatusBadgeProps {
  status: OrganizationStatus | SubscriptionStatus | "Active" | "Suspended" | "Inactive" | SupportStatus | SupportPriority | string;
  size?: "default" | "sm" | "lg";
  className?: string;
  showIcon?: boolean;
}

export function ControlStatusBadge({
  status,
  size = "sm",
  className,
  showIcon = true,
}: ControlStatusBadgeProps) {
  switch (status) {
    case "Active":
    case "Resolved":
      return (
        <Badge variant="success" size={size} className={className}>
          {showIcon && <CheckCircle2 className="h-2.5 w-2.5 mr-1" />}
          {status}
        </Badge>
      );
    case "Trial":
    case "In Progress":
      return (
        <Badge variant="info" size={size} className={className}>
          {showIcon && <Clock className="h-2.5 w-2.5 mr-1" />}
          {status}
        </Badge>
      );
    case "Past Due":
    case "Waiting":
    case "High":
      return (
        <Badge variant="warning" size={size} className={className}>
          {showIcon && <AlertTriangle className="h-2.5 w-2.5 mr-1" />}
          {status}
        </Badge>
      );
    case "Suspended":
    case "Critical":
      return (
        <Badge variant="destructive" size={size} className={className}>
          {showIcon && <ShieldAlert className="h-2.5 w-2.5 mr-1" />}
          {status}
        </Badge>
      );
    case "Cancelled":
    case "Expired":
    case "Inactive":
    case "Closed":
      return (
        <Badge variant="neutral" size={size} className={className}>
          {showIcon && <XCircle className="h-2.5 w-2.5 mr-1" />}
          {status}
        </Badge>
      );
    case "Open":
    case "Medium":
      return (
        <Badge variant="secondary" size={size} className={className}>
          {status}
        </Badge>
      );
    case "Low":
    default:
      return (
        <Badge variant="neutral" size={size} className={className}>
          {status}
        </Badge>
      );
  }
}
