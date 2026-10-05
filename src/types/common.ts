/**
 * BunkOS Common & Foundational Type Definitions
 * Based on BunkOS PRD terminology and operational models.
 */

export type BunkOSStatus =
  | "Active"
  | "Inactive"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Completed"
  | "Failed"
  | "Warning"
  | "Expired"
  | "Overdue"
  | "In Progress";

/**
 * Architectural Plane distinction:
 * - WEB: Station operational plane (Dealer, Manager, Attendant)
 * - CONTROL: Platform management plane (Super Admin, Support, Platform Auditor)
 */
export type AppPlane = "WEB" | "CONTROL";

/**
 * Web Plane Operational Roles
 */
export type WebRole = "DEALER_OWNER" | "STATION_MANAGER" | "PUMP_OPERATOR";

/**
 * Control Plane Platform Roles
 */
export type ControlRole = "SUPER_ADMIN" | "SUPPORT_AGENT" | "COMPLIANCE_AUDITOR";

/**
 * Unified User Role
 */
export type UserRole = WebRole | ControlRole;

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface MetricCardProps {
  title: string;
  value: string | number;
  secondaryValue?: string;
  change?: {
    value: number;
    trend: "up" | "down" | "neutral";
    label?: string;
  };
  icon?: React.ReactNode;
  badge?: {
    text: string;
    variant?: "default" | "success" | "warning" | "error" | "info" | "neutral";
  };
  footer?: React.ReactNode;
  className?: string;
}

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  width?: string;
  render?: (item: T) => React.ReactNode;
  sortable?: boolean;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
}
