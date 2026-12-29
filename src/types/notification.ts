export type NotificationType = 
  | "SHIFT_PENDING_VERIFICATION"
  | "PAYMENT_SUBMITTED"
  | "METER_SALES_VARIANCE"
  | "LOW_STOCK"
  | "DELIVERY_DISCREPANCY"
  | "CREDIT_OVERDUE"
  | "DOCUMENT_EXPIRING"
  | "DOCUMENT_EXPIRED"
  | "MAINTENANCE_DUE"
  | "MAINTENANCE_OVERDUE"
  | "AUDIT_PENDING"
  | "SYSTEM_ALERT";

export type NotificationSeverity = "INFO" | "WARNING" | "CRITICAL";
export type NotificationStatus = "UNREAD" | "READ";

export interface SystemNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  severity: NotificationSeverity;
  status: NotificationStatus;
  createdAt: string;
  readAt?: string;
  
  stationId?: string;
  recipientRoles: string[];
  
  actionUrl?: string;
}

export interface NotificationFilter {
  stationId?: string;
  status?: "ALL" | "UNREAD" | "READ";
  severity?: "ALL" | NotificationSeverity;
}
