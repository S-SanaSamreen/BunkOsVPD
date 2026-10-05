import { SystemNotification } from "@/types/notification";

export const mockNotifications: SystemNotification[] = [
  {
    id: "notif-01",
    type: "LOW_STOCK",
    title: "Low Tank Inventory Alert",
    message: "Underground Tank #1 (MS Petrol) is below 15% threshold at Highway Super Fuels.",
    severity: "WARNING",
    status: "UNREAD",
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(), // 8 mins ago
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/inventory"
  },
  {
    id: "notif-02",
    type: "SHIFT_PENDING_VERIFICATION",
    title: "Closing Meter Reading Submitted",
    message: "Shift A meter logs submitted by Operator Ramesh K. Ready for Manager sign-off.",
    severity: "INFO",
    status: "UNREAD",
    createdAt: new Date(Date.now() - 24 * 60000).toISOString(), // 24 mins ago
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/shifts"
  },
  {
    id: "notif-03",
    type: "DELIVERY_DISCREPANCY",
    title: "Tanker Decantation Verified",
    message: "Tanker TT TS 09 UA 4421 decanted 12,000 L HSD with +22 L variance (within limit).",
    severity: "INFO",
    status: "READ",
    createdAt: new Date(Date.now() - 120 * 60000).toISOString(), // 2 hours ago
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/deliveries"
  },
  {
    id: "notif-04",
    type: "DOCUMENT_EXPIRING",
    title: "Dispenser Calibration Expiring",
    message: "Dispenser 03 (Bay C) weights & measures calibration certificate expires in 7 days.",
    severity: "CRITICAL",
    status: "READ",
    createdAt: new Date(Date.now() - 1440 * 60000).toISOString(), // 1 day ago
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/compliance"
  },
  {
    id: "notif-05",
    type: "METER_SALES_VARIANCE",
    title: "Meter vs Sales Variance Detected",
    message: "Shift C has a variance of -15L between meter readings and recorded sales.",
    severity: "CRITICAL",
    status: "UNREAD",
    createdAt: new Date(Date.now() - 2880 * 60000).toISOString(), // 2 days ago
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/audit"
  },
  {
    id: "notif-06",
    type: "CREDIT_OVERDUE",
    title: "Credit Overdue Alert",
    message: "Customer 'Navayuga Engineering' has overdue invoices exceeding 30 days.",
    severity: "WARNING",
    status: "UNREAD",
    createdAt: new Date(Date.now() - 4000 * 60000).toISOString(), // ~3 days ago
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/credit"
  },
  {
    id: "notif-07",
    type: "AUDIT_PENDING",
    title: "Reconciliation Required",
    message: "2 open reconciliation records require manager review.",
    severity: "WARNING",
    status: "READ",
    createdAt: new Date(Date.now() - 5000 * 60000).toISOString(),
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/audit"
  },
  {
    id: "notif-08",
    type: "MAINTENANCE_DUE",
    title: "Scheduled Maintenance Due",
    message: "Preventive maintenance for Air Compressor is due tomorrow.",
    severity: "INFO",
    status: "UNREAD",
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    stationId: "stn-01",
    recipientRoles: ["DEALER_OWNER", "STATION_MANAGER"],
    actionUrl: "/manager/maintenance"
  },
  {
    id: "notif-09",
    type: "SYSTEM_ALERT",
    title: "Duty Terminal Activated",
    message: "Shift operations have begun on Bay A.",
    severity: "INFO",
    status: "UNREAD",
    createdAt: new Date(Date.now() - 5 * 60000).toISOString(),
    stationId: "stn-01",
    recipientRoles: ["PUMP_OPERATOR"],
    actionUrl: "/attendant/dashboard"
  }
];
