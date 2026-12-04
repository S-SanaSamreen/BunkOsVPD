import { UserRole } from "@/types/common";

/**
 * BunkOS Route Registry
 * Authoritative single source of truth for all application routes.
 */
export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  FORGOT_PASSWORD: "/forgot-password",
  UNAUTHORIZED: "/unauthorized",

  // Web Plane: Dealer / Owner (Monitor + Analyze + Control)
  DEALER: {
    DASHBOARD: "/dealer/dashboard",
    STATIONS: "/dealer/stations",
    SUPPLIERS: "/dealer/suppliers",
    SHIFTS: "/dealer/shifts",
    METER_READINGS: "/dealer/meter-readings",
    FUEL_DISPENSING: "/dealer/fuel-dispensing",
    SALES: "/dealer/sales",
    INVENTORY: "/dealer/inventory",
    RECONCILIATION: "/dealer/sales",
    CREDIT: "/dealer/credit",
    DELIVERIES: "/dealer/deliveries",
    COMPLIANCE: "/dealer/compliance",
    MAINTENANCE: "/dealer/maintenance",
    AUDIT: "/dealer/audit",
    REPORTS: "/dealer/reports",
    ANALYTICS: "/dealer/analytics",
    NOTIFICATIONS: "/dealer/notifications",
    USERS: "/dealer/users",
    STAFF: "/dealer/users",
    SETTINGS: "/dealer/settings",
  },

  // Web Plane: Station Manager (Operate + Verify + Reconcile)
  MANAGER: {
    DASHBOARD: "/manager/dashboard",
    OPERATIONS: "/manager/operations",
    VERIFICATION: "/manager/verification",
    VARIANCES: "/manager/verification?tab=variances",
    SHIFTS: "/manager/shifts",
    METER_READINGS: "/manager/meter-readings",
    FUEL_DISPENSING: "/manager/fuel-dispensing",
    LUBRICANTS: "/manager/inventory?tab=lubricants",
    SALES: "/manager/sales",
    INVENTORY: "/manager/inventory",
    DIPS: "/manager/dip-readings",
    DIP_READINGS: "/manager/dip-readings",
    FUEL_PRICES: "/manager/fuel-prices",
    DISPENSERS: "/manager/dispensers",
    RECONCILIATION: "/manager/sales",
    DELIVERIES: "/manager/deliveries",
    CREDIT: "/manager/credit",
    COMPLIANCE: "/manager/compliance",
    MAINTENANCE: "/manager/maintenance",
    AUDIT: "/manager/audit",
    DAILY_WORK_REPORTS: "/manager/reports?tab=daily-work",
    REPORTS: "/manager/reports",
    ANALYTICS: "/manager/analytics",
    NOTIFICATIONS: "/manager/notifications",
    ATTENDANTS: "/manager/attendants",
    PUMP_ATTENDANTS: "/manager/attendants",
    STAFF: "/manager/attendants",
    SETTINGS: "/manager/settings",
    FEEDBACK: "/manager/feedback",
    SHIFT_RECONCILIATION: "/manager/sales?tab=shift-reconciliation",
  },

  // Web Plane: Pump Attendant / Operator (Record + Submit)
  ATTENDANT: {
    DASHBOARD: "/attendant/dashboard",
    SHIFTS: "/attendant/shifts",
    SHIFT_SUBMISSION: "/attendant/shift-submission",
    VERIFICATION: "/attendant/verification",
    METER_READINGS: "/attendant/meter-readings",
    FUEL_DISPENSING: "/attendant/fuel-dispensing",
    LUBRICANTS: "/attendant/lubricants",
    SALES: "/attendant/sales",
    INVENTORY: "/attendant/inventory",
    METER_OPENING: "/attendant/meter/opening",
    METER_CLOSING: "/attendant/meter/closing",
    HANDOVER: "/attendant/sales",
    RECEIPTS: "/attendant/receipts",
    NOTIFICATIONS: "/attendant/notifications",
    PROFILE: "/attendant/profile",
  },

  // Control Plane (Platform Administration & Multi-Tenant Oversight)
  CONTROL: {
    DASHBOARD: "/control/dashboard",
    ORGANIZATIONS: "/control/organizations",
    DEALERS: "/control/dealers",
    STATIONS: "/control/stations",
    USERS: "/control/users",
    SUBSCRIPTIONS: "/control/subscriptions",
    FEATURE_CONFIG: "/control/feature-configuration",
    AUDIT_LOGS: "/control/audit-logs",
    SUPPORT: "/control/support",
  },
} as const;

/**
 * Direct mapping from user role to primary landing route after successful login
 */
export const ROLE_LANDING_ROUTES: Record<UserRole, string> = {
  DEALER_OWNER: ROUTES.DEALER.DASHBOARD,
  STATION_MANAGER: ROUTES.MANAGER.DASHBOARD,
  PUMP_OPERATOR: ROUTES.ATTENDANT.DASHBOARD,
  SUPER_ADMIN: ROUTES.CONTROL.DASHBOARD,
  SUPPORT_AGENT: ROUTES.CONTROL.DASHBOARD,
  COMPLIANCE_AUDITOR: ROUTES.CONTROL.AUDIT_LOGS,
};
