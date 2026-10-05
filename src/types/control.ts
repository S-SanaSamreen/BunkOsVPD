import { BunkOSStatus, WebRole, ControlRole } from "./common";

/**
 * SaaS Customer / Tenant Model
 */
export type OrganizationStatus = "Active" | "Trial" | "Suspended" | "Inactive";

export interface Organization {
  id: string;
  name: string;
  legalName: string;
  contactPerson: string;
  email: string;
  phone: string;
  status: OrganizationStatus;
  subscriptionPlan: "Starter" | "Growth" | "Enterprise";
  subscriptionStatus: "Trial" | "Active" | "Past Due" | "Suspended" | "Cancelled";
  subscriptionRenewalDate: string;
  stationCount: number;
  userCount: number;
  activeUsersCount: number;
  address: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  createdAt: string;
  lastActivityAt: string;
  enabledFeatures: string[];
}

export interface OrganizationFormData {
  name: string;
  legalName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  subscriptionPlan: "Starter" | "Growth" | "Enterprise";
  status: OrganizationStatus;
}

export interface OrganizationFilter {
  search?: string;
  status?: OrganizationStatus | "ALL";
  plan?: string | "ALL";
}

/**
 * Platform-wide Station Catalog Model
 */
export interface PlatformStation {
  id: string;
  code: string;
  name: string;
  organizationId: string;
  organizationName: string;
  city: string;
  state: string;
  status: BunkOSStatus;
  operatingStatus: "Open" | "Closed" | "Maintenance";
  dispenserCount: number;
  nozzleCount: number;
  tankCount: number;
  assignedManagersCount: number;
  assignedAttendantsCount: number;
  createdAt: string;
  lastActivityAt: string;
}

export interface PlatformStationFilter {
  search?: string;
  organizationId?: string | "ALL";
  status?: BunkOSStatus | "ALL";
  city?: string;
}

/**
 * Platform-wide User Model
 */
export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: WebRole | ControlRole;
  organizationId: string;
  organizationName: string;
  stationIds: string[];
  stationNames: string[];
  status: "Active" | "Inactive" | "Suspended";
  lastLoginAt: string;
  createdAt: string;
}

export interface PlatformUserFilter {
  search?: string;
  organizationId?: string | "ALL";
  role?: string | "ALL";
  status?: "Active" | "Inactive" | "Suspended" | "ALL";
}

/**
 * SaaS Subscription & Plan Models
 */
export type PlanBillingInterval = "MONTHLY" | "ANNUAL";

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: "starter" | "growth" | "enterprise";
  description: string;
  pricePerMonth: number;
  billingInterval: PlanBillingInterval;
  maxStations: number;
  maxUsers: number;
  status: "Active" | "Inactive" | "Archived";
  features: string[];
  subscriberCount: number;
}

export type SubscriptionStatus = "Trial" | "Active" | "Past Due" | "Suspended" | "Cancelled" | "Expired";

export interface OrganizationSubscription {
  id: string;
  organizationId: string;
  organizationName: string;
  planId: string;
  planName: string;
  status: SubscriptionStatus;
  amount: number;
  billingInterval: PlanBillingInterval;
  startDate: string;
  renewalDate: string;
  currentStationsCount: number;
  maxStations: number;
  currentUsersCount: number;
  maxUsers: number;
  autoRenew: boolean;
}

/**
 * Feature Entitlements Model
 */
export interface PlatformFeature {
  id: string;
  key: string;
  name: string;
  category: "Operations" | "Sales" | "Inventory" | "Reports" | "Analytics" | "Compliance" | "Maintenance" | "Credit" | "Notifications";
  description: string;
  globalStatus: "ENABLED" | "DISABLED" | "BETA";
  enabledOrgCount: number;
  tierRequirement: "Starter" | "Growth" | "Enterprise";
  updatedAt: string;
}

export interface OrganizationFeatureOverride {
  organizationId: string;
  featureKey: string;
  enabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

/**
 * Support Ticket Model
 */
export type SupportPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type SupportStatus = "OPEN" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED";
export type SupportCategory = "BILLING" | "CONNECTIVITY" | "INTEGRATION" | "HARDWARE" | "ACCESS" | "GENERAL";

export interface SupportIssue {
  id: string;
  organizationId: string;
  organizationName: string;
  stationId?: string;
  stationName?: string;
  reportedBy: string;
  reportedByEmail: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: SupportStatus;
  subject: string;
  description: string;
  assignedTo?: string;
  internalNotes?: Array<{
    id: string;
    author: string;
    text: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface SupportIssueFilter {
  search?: string;
  organizationId?: string | "ALL";
  status?: SupportStatus | "ALL";
  priority?: SupportPriority | "ALL";
  category?: SupportCategory | "ALL";
}

/**
 * Platform Audit Log Model
 */
export interface PlatformAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  organizationId?: string;
  organizationName?: string;
  resource: string;
  resourceId: string;
  result: "SUCCESS" | "FAILED" | "DENIED";
  ipAddress: string;
  details: string;
}

export interface PlatformAuditLogFilter {
  search?: string;
  organizationId?: string | "ALL";
  action?: string | "ALL";
  result?: "SUCCESS" | "FAILED" | "DENIED" | "ALL";
  startDate?: string;
  endDate?: string;
}
