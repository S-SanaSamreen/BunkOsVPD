import { UserRole, AppPlane } from "@/types/common";

export interface RoleMetadata {
  label: string;
  plane: AppPlane;
  description: string;
  focus: string;
}

export const ROLES: Record<UserRole, RoleMetadata> = {
  // Web Plane Roles (PRD Operational Hierarchy)
  DEALER_OWNER: {
    label: "Dealer / Owner",
    plane: "WEB",
    description: "Business owner oversight, multi-station analytics, profit margins, and audit control.",
    focus: "Monitor + Analyze + Control",
  },
  STATION_MANAGER: {
    label: "Station Manager",
    plane: "WEB",
    description: "Daily fuel shift operations, dip readings, tanker receipts, and staff allocation.",
    focus: "Operate + Verify + Reconcile",
  },
  PUMP_OPERATOR: {
    label: "Pump Attendant / Operator",
    plane: "WEB",
    description: "Nozzle meter readings, shift handover, and cash/UPI collection recording.",
    focus: "Record + Submit",
  },

  // Control Plane Roles
  SUPER_ADMIN: {
    label: "Super Admin",
    plane: "CONTROL",
    description: "Full platform management, system telemetry, and multi-tenant oversight.",
    focus: "Platform Governance",
  },
  SUPPORT_AGENT: {
    label: "Support Specialist",
    plane: "CONTROL",
    description: "Customer issue resolution, tenant troubleshooting, and audit inspection.",
    focus: "Tenant Support",
  },
  COMPLIANCE_AUDITOR: {
    label: "Compliance Auditor",
    plane: "CONTROL",
    description: "Statutory documentation, calibration verification, and safety audits.",
    focus: "Statutory Compliance",
  },
} as const;
