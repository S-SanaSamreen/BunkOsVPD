import { UserRole } from "@/types/common";

export type Permission =
  | "station:read"
  | "station:write"
  | "fuel:read"
  | "fuel:dip_entry"
  | "meter:read"
  | "meter:submit"
  | "reconciliation:approve"
  | "credit:manage"
  | "compliance:upload"
  | "system:admin"
  | "support:read";

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  // Web Plane Roles
  DEALER_OWNER: [
    "station:read",
    "station:write",
    "fuel:read",
    "meter:read",
    "reconciliation:approve",
    "credit:manage",
    "compliance:upload",
  ],
  STATION_MANAGER: [
    "station:read",
    "fuel:read",
    "fuel:dip_entry",
    "meter:read",
    "meter:submit",
    "reconciliation:approve",
    "credit:manage",
    "compliance:upload",
  ],
  PUMP_OPERATOR: [
    "fuel:read",
    "meter:read",
    "meter:submit",
  ],

  // Control Plane Roles
  SUPER_ADMIN: [
    "station:read",
    "station:write",
    "fuel:read",
    "fuel:dip_entry",
    "meter:read",
    "meter:submit",
    "reconciliation:approve",
    "credit:manage",
    "compliance:upload",
    "system:admin",
    "support:read",
  ],
  SUPPORT_AGENT: [
    "station:read",
    "support:read",
  ],
  COMPLIANCE_AUDITOR: [
    "station:read",
    "fuel:read",
    "meter:read",
    "compliance:upload",
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
