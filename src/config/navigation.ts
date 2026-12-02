import React from "react";
import {
  LayoutDashboard,
  ClipboardCheck,
  Fuel,
  Gauge,
  Receipt,
  Truck,
  CreditCard,
  FileCheck2,
  Wrench,
  BarChart3,
  Users,
  Settings,
  Building2,
  Layers,
  ShieldAlert,
  Headphones,
  Sliders,
  Clock,
  Droplets,
  Bell,
  Activity,
  CheckSquare,
  AlertTriangle,
  Ruler,
  IndianRupee,
  MessageSquare,
  Package,
  FileText,
  Scale,
  Send,
} from "lucide-react";
import { UserRole, AppPlane } from "@/types/common";
import { ROUTES } from "@/lib/constants/routes";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
  allowedRoles: UserRole[];
  plane: AppPlane;
  badge?: string | number;
  badgeVariant?: "default" | "success" | "warning" | "destructive" | "info" | "neutral";
  exact?: boolean;
  children?: NavItem[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

/**
 * Master Registry of all BunkOS Navigation Items
 * Roles strictly adhere to PRD responsibilities:
 * - Dealer / Owner: Monitor + Analyze + Control
 * - Station Manager: Operate + Verify + Reconcile
 * - Pump Attendant / Operator: Record + Submit
 * - Control Plane: Platform Administration & Governance
 */
export const BUNKOS_NAVIGATION_ITEMS: NavItem[] = [
  // ==========================================
  // ==========================================
  // WEB PLANE: DEALER / OWNER (Monitor + Analyze + Control)
  // ==========================================
  {
    id: "dealer-dashboard",
    label: "Overview",
    href: ROUTES.DEALER.DASHBOARD,
    icon: LayoutDashboard,
    group: "Overview",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
    exact: true,
  },
  {
    id: "dealer-notifications",
    label: "Notifications & Alerts",
    href: ROUTES.DEALER.NOTIFICATIONS,
    icon: Bell,
    group: "Overview",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- REVENUE & SALES ---
  {
    id: "dealer-sales",
    label: "Sales",
    href: ROUTES.DEALER.SALES,
    icon: Receipt,
    group: "Revenue & Sales",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-reports",
    label: "Revenue / Reports",
    href: ROUTES.DEALER.REPORTS,
    icon: Layers,
    group: "Revenue & Sales",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-analytics",
    label: "Analytics",
    href: ROUTES.DEALER.ANALYTICS,
    icon: BarChart3,
    group: "Revenue & Sales",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- FINANCE ---
  {
    id: "dealer-reconciliation",
    label: "Payments / Reconciliation",
    href: ROUTES.DEALER.SALES,
    icon: CheckSquare,
    group: "Finance",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-credit",
    label: "Credit & Receivables",
    href: ROUTES.DEALER.CREDIT,
    icon: CreditCard,
    group: "Finance",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- BUSINESS ---
  {
    id: "dealer-stations",
    label: "Stations",
    href: ROUTES.DEALER.STATIONS,
    icon: Building2,
    group: "Business",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-users",
    label: "Users",
    href: ROUTES.DEALER.USERS,
    icon: Users,
    group: "Business",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-suppliers",
    label: "Fuel Suppliers",
    href: ROUTES.DEALER.SUPPLIERS,
    icon: Truck,
    group: "Business",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // --- ADMINISTRATION ---
  {
    id: "dealer-compliance",
    label: "Compliance",
    href: ROUTES.DEALER.COMPLIANCE,
    icon: FileCheck2,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-maintenance",
    label: "Maintenance",
    href: ROUTES.DEALER.MAINTENANCE,
    icon: Wrench,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-audit",
    label: "Audit",
    href: ROUTES.DEALER.AUDIT,
    icon: ClipboardCheck,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },
  {
    id: "dealer-settings",
    label: "Settings",
    href: ROUTES.DEALER.SETTINGS,
    icon: Settings,
    group: "Administration",
    allowedRoles: ["DEALER_OWNER"],
    plane: "WEB",
  },

  // ==========================================
  // WEB PLANE: STATION MANAGER (Operate + Verify + Reconcile)
  // ==========================================
  {
    id: "manager-dashboard",
    label: "Station Dashboard",
    href: ROUTES.MANAGER.DASHBOARD,
    icon: LayoutDashboard,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
    exact: true,
  },
  {
    id: "manager-operations",
    label: "Daily Operations",
    href: ROUTES.MANAGER.OPERATIONS,
    icon: Activity,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-verification",
    label: "Attendant Verification",
    href: ROUTES.MANAGER.VERIFICATION,
    icon: CheckSquare,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-variances",
    label: "Variance Management",
    href: ROUTES.MANAGER.VARIANCES,
    icon: AlertTriangle,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-notifications",
    label: "Notifications",
    href: ROUTES.MANAGER.NOTIFICATIONS,
    icon: Bell,
    group: "Overview",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-shift-reconciliation",
    label: "Shift Reconciliation",
    href: ROUTES.MANAGER.SHIFT_RECONCILIATION,
    icon: Scale,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
    badge: "New",
    badgeVariant: "info",
  },
  {
    id: "manager-shifts",
    label: "Shift Operations",
    href: ROUTES.MANAGER.SHIFTS,
    icon: Clock,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
    badge: "Live",
    badgeVariant: "success",
  },
  {
    id: "manager-meter-readings",
    label: "Meter Readings",
    href: ROUTES.MANAGER.METER_READINGS,
    icon: Gauge,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-dip-readings",
    label: "Daily Dip Readings",
    href: ROUTES.MANAGER.DIP_READINGS,
    icon: Ruler,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-fuel-prices",
    label: "Fuel Price Updates",
    href: ROUTES.MANAGER.FUEL_PRICES,
    icon: IndianRupee,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-fuel-dispensing",
    label: "Fuel Dispensing",
    href: ROUTES.MANAGER.FUEL_DISPENSING,
    icon: Droplets,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-lubricants",
    label: "Lubricants Sales",
    href: ROUTES.MANAGER.LUBRICANTS,
    icon: Package,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-inventory",
    label: "Fuel Inventory",
    href: ROUTES.MANAGER.INVENTORY,
    icon: Fuel,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-dispensers",
    label: "Dispensers & Nozzles",
    href: ROUTES.MANAGER.DISPENSERS,
    icon: Gauge,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-sales",
    label: "Sales & Reconciliation",
    href: ROUTES.MANAGER.SALES,
    icon: Receipt,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-deliveries",
    label: "Tanker Decantations",
    href: ROUTES.MANAGER.DELIVERIES,
    icon: Truck,
    group: "Daily Operations",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-credit",
    label: "Fleet Khata Ledger",
    href: ROUTES.MANAGER.CREDIT,
    icon: CreditCard,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-compliance",
    label: "Compliance & Safety",
    href: ROUTES.MANAGER.COMPLIANCE,
    icon: FileCheck2,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-maintenance",
    label: "Equipment & Maintenance",
    href: ROUTES.MANAGER.MAINTENANCE,
    icon: Wrench,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-audit",
    label: "Audit & Reconciliation",
    href: ROUTES.MANAGER.AUDIT,
    icon: ClipboardCheck,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-daily-work-reports",
    label: "Daily Work Reports",
    href: ROUTES.MANAGER.DAILY_WORK_REPORTS,
    icon: FileText,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-reports",
    label: "Station Reports",
    href: ROUTES.MANAGER.REPORTS,
    icon: Layers,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-analytics",
    label: "Station Analytics",
    href: ROUTES.MANAGER.ANALYTICS,
    icon: BarChart3,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-attendants",
    label: "Pump Attendants",
    href: ROUTES.MANAGER.ATTENDANTS,
    icon: Users,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-feedback",
    label: "Customer Feedback",
    href: ROUTES.MANAGER.FEEDBACK,
    icon: MessageSquare,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },
  {
    id: "manager-settings",
    label: "Station Settings",
    href: ROUTES.MANAGER.SETTINGS,
    icon: Settings,
    group: "Records & Staff",
    allowedRoles: ["STATION_MANAGER"],
    plane: "WEB",
  },

  // ==========================================
  // WEB PLANE: PUMP OPERATOR (Record + Submit)
  // ==========================================
  {
    id: "attendant-dashboard",
    label: "Duty Terminal",
    href: ROUTES.ATTENDANT.DASHBOARD,
    icon: LayoutDashboard,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
    exact: true,
  },
  {
    id: "attendant-notifications",
    label: "Notifications",
    href: ROUTES.ATTENDANT.NOTIFICATIONS,
    icon: Bell,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-shifts",
    label: "My Shifts",
    href: ROUTES.ATTENDANT.SHIFTS,
    icon: Clock,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-shift-submission",
    label: "Submit Shift",
    href: ROUTES.ATTENDANT.SHIFT_SUBMISSION,
    icon: Send,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-verification",
    label: "Verification Status",
    href: ROUTES.ATTENDANT.VERIFICATION,
    icon: CheckSquare,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-meter-readings",
    label: "Meter Readings",
    href: ROUTES.ATTENDANT.METER_READINGS,
    icon: Gauge,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-fuel-dispensing",
    label: "Fuel Dispensing",
    href: ROUTES.ATTENDANT.FUEL_DISPENSING,
    icon: Droplets,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-lubricants",
    label: "Lubricants Sales",
    href: ROUTES.ATTENDANT.LUBRICANTS,
    icon: Package,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-sales",
    label: "My Sales",
    href: ROUTES.ATTENDANT.SALES,
    icon: Receipt,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-inventory",
    label: "Fuel Availability",
    href: ROUTES.ATTENDANT.INVENTORY,
    icon: Fuel,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-receipts",
    label: "Recent Deliveries",
    href: ROUTES.ATTENDANT.RECEIPTS,
    icon: Truck,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },
  {
    id: "attendant-profile",
    label: "My Profile",
    href: ROUTES.ATTENDANT.PROFILE,
    icon: Settings,
    group: "Duty Session",
    allowedRoles: ["PUMP_OPERATOR"],
    plane: "WEB",
  },

  // ==========================================
  // CONTROL PLANE: PLATFORM ADMIN
  // ==========================================
  {
    id: "control-dashboard",
    label: "Dashboard",
    href: ROUTES.CONTROL.DASHBOARD,
    icon: LayoutDashboard,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"],
    plane: "CONTROL",
    exact: true,
  },
  {
    id: "control-organizations",
    label: "Organizations",
    href: ROUTES.CONTROL.ORGANIZATIONS,
    icon: Building2,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT"],
    plane: "CONTROL",
  },
  {
    id: "control-stations",
    label: "Stations",
    href: ROUTES.CONTROL.STATIONS,
    icon: Fuel,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"],
    plane: "CONTROL",
  },
  {
    id: "control-users",
    label: "Users",
    href: ROUTES.CONTROL.USERS,
    icon: Users,
    group: "Platform",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT"],
    plane: "CONTROL",
  },
  {
    id: "control-subscriptions",
    label: "Plans & Subscriptions",
    href: ROUTES.CONTROL.SUBSCRIPTIONS,
    icon: Layers,
    group: "Billing",
    allowedRoles: ["SUPER_ADMIN"],
    plane: "CONTROL",
  },
  {
    id: "control-feature-config",
    label: "Feature Configuration",
    href: ROUTES.CONTROL.FEATURE_CONFIG,
    icon: Sliders,
    group: "Configuration",
    allowedRoles: ["SUPER_ADMIN"],
    plane: "CONTROL",
  },
  {
    id: "control-support",
    label: "Support / Issues",
    href: ROUTES.CONTROL.SUPPORT,
    icon: Headphones,
    group: "Support",
    allowedRoles: ["SUPER_ADMIN", "SUPPORT_AGENT"],
    plane: "CONTROL",
  },
  {
    id: "control-audit-logs",
    label: "Audit Logs",
    href: ROUTES.CONTROL.AUDIT_LOGS,
    icon: ShieldAlert,
    group: "Governance",
    allowedRoles: ["SUPER_ADMIN", "COMPLIANCE_AUDITOR"],
    plane: "CONTROL",
  },
];

/**
 * Filter and group navigation items based on the user's role and plane.
 */
export function getNavigationForRole(role: UserRole, plane: AppPlane = "WEB"): NavGroup[] {
  const filtered = BUNKOS_NAVIGATION_ITEMS.filter(
    (item) => item.plane === plane && item.allowedRoles.includes(role)
  );

  const groupsMap = new Map<string, NavItem[]>();

  filtered.forEach((item) => {
    const existing = groupsMap.get(item.group) || [];
    existing.push(item);
    groupsMap.set(item.group, existing);
  });

  const result: NavGroup[] = [];
  groupsMap.forEach((items, groupLabel) => {
    result.push({
      id: groupLabel.toLowerCase().replace(/[^a-z0-9]/g, "-"),
      label: groupLabel,
      items,
    });
  });

  return result;
}

/**
 * Determine if a route is active with prefix matching support.
 * For example, "/dealer/stations/stn-01/dispensers" activates "/dealer/stations".
 */
export function isRouteActive(currentPath: string, targetHref: string, exact: boolean = false): boolean {
  if (exact || targetHref === "/") {
    return currentPath === targetHref;
  }
  return currentPath === targetHref || currentPath.startsWith(`${targetHref}/`);
}
