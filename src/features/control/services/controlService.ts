import {
  Organization,
  OrganizationFormData,
  OrganizationFilter,
  OrganizationStatus,
  PlatformStation,
  PlatformStationFilter,
  PlatformUser,
  PlatformUserFilter,
  SubscriptionPlan,
  OrganizationSubscription,
  PlatformFeature,
  SupportIssue,
  SupportIssueFilter,
  SupportStatus,
  PlatformAuditLog,
  PlatformAuditLogFilter,
} from "@/types/control";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface ControlDashboardOverview {
  metrics: {
    totalOrganizations: number;
    activeOrganizations: number;
    totalStations: number;
    activeStations: number;
    totalUsers: number;
    activeUsers: number;
    activeSubscriptions: number;
    trialOrganizations: number;
    pastDueOrganizations: number;
    openSupportTickets: number;
  };
  growthTrend: Array<{ label: string; value: number }>;
  subscriptionDistribution: Array<{ label: string; value: number; formattedValue: string }>;
  recentOrganizations: Organization[];
  recentAuditLogs: PlatformAuditLog[];
  recentSupportIssues: SupportIssue[];
  lastRefreshedAt: string;
}

export interface IControlService {
  getDashboardOverview(): Promise<ControlDashboardOverview>;
  getOrganizations(filter?: OrganizationFilter): Promise<Organization[]>;
  getOrganizationById(id: string): Promise<Organization | null>;
  createOrganization(data: OrganizationFormData): Promise<Organization>;
  updateOrganization(id: string, data: Partial<OrganizationFormData>): Promise<Organization>;
  setOrganizationStatus(id: string, status: OrganizationStatus): Promise<Organization>;
  getStations(filter?: PlatformStationFilter): Promise<PlatformStation[]>;
  getUsers(filter?: PlatformUserFilter): Promise<PlatformUser[]>;
  setUserStatus(id: string, status: "Active" | "Inactive" | "Suspended"): Promise<PlatformUser>;
  getPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptions(): Promise<OrganizationSubscription[]>;
  changeOrganizationSubscription(orgId: string, planId: string): Promise<OrganizationSubscription>;
  getFeatures(): Promise<PlatformFeature[]>;
  updateGlobalFeature(key: string, status: "ENABLED" | "DISABLED" | "BETA"): Promise<PlatformFeature>;
  toggleOrganizationFeature(orgId: string, featureKey: string, enabled: boolean): Promise<Organization>;
  getSupportIssues(filter?: SupportIssueFilter): Promise<SupportIssue[]>;
  updateSupportIssue(id: string, status: SupportStatus, assignedTo?: string, note?: string): Promise<SupportIssue>;
  getAuditLogs(filter?: PlatformAuditLogFilter): Promise<PlatformAuditLog[]>;
}

export class ApiControlService implements IControlService {
  async getDashboardOverview(): Promise<ControlDashboardOverview> {
    return apiFetch<ControlDashboardOverview>("/control/overview");
  }

  async getOrganizations(filter?: OrganizationFilter): Promise<Organization[]> {
    const params = new URLSearchParams();
    if (filter?.search) params.set("search", filter.search);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.plan && filter.plan !== "ALL") params.set("plan", filter.plan);
    const qs = params.toString();
    return apiFetch<Organization[]>(`/control/organizations${qs ? `?${qs}` : ""}`);
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    try {
      return await apiFetch<Organization>(`/control/organizations/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async createOrganization(data: OrganizationFormData): Promise<Organization> {
    return apiFetch<Organization>("/control/organizations", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateOrganization(
    id: string,
    data: Partial<OrganizationFormData>
  ): Promise<Organization> {
    return apiFetch<Organization>(`/control/organizations/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async setOrganizationStatus(
    id: string,
    status: OrganizationStatus
  ): Promise<Organization> {
    return apiFetch<Organization>(`/control/organizations/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getStations(filter?: PlatformStationFilter): Promise<PlatformStation[]> {
    const params = new URLSearchParams();
    if (filter?.search) params.set("search", filter.search);
    if (filter?.organizationId && filter.organizationId !== "ALL") {
      params.set("organizationId", filter.organizationId);
    }
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.city) params.set("city", filter.city);
    const qs = params.toString();
    return apiFetch<PlatformStation[]>(`/control/stations${qs ? `?${qs}` : ""}`);
  }

  async getUsers(filter?: PlatformUserFilter): Promise<PlatformUser[]> {
    const params = new URLSearchParams();
    if (filter?.search) params.set("search", filter.search);
    if (filter?.organizationId && filter.organizationId !== "ALL") {
      params.set("organizationId", filter.organizationId);
    }
    if (filter?.role && filter.role !== "ALL") params.set("role", filter.role);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    const qs = params.toString();
    return apiFetch<PlatformUser[]>(`/control/users${qs ? `?${qs}` : ""}`);
  }

  async setUserStatus(
    id: string,
    status: "Active" | "Inactive" | "Suspended"
  ): Promise<PlatformUser> {
    return apiFetch<PlatformUser>(`/control/users/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getPlans(): Promise<SubscriptionPlan[]> {
    return apiFetch<SubscriptionPlan[]>("/control/plans");
  }

  async getSubscriptions(): Promise<OrganizationSubscription[]> {
    return apiFetch<OrganizationSubscription[]>("/control/subscriptions");
  }

  async changeOrganizationSubscription(
    orgId: string,
    planId: string
  ): Promise<OrganizationSubscription> {
    return apiFetch<OrganizationSubscription>(
      `/control/organizations/${encodeURIComponent(orgId)}/subscription`,
      {
        method: "POST",
        body: JSON.stringify({ planId }),
      }
    );
  }

  async getFeatures(): Promise<PlatformFeature[]> {
    return apiFetch<PlatformFeature[]>("/control/features");
  }

  async updateGlobalFeature(
    key: string,
    status: "ENABLED" | "DISABLED" | "BETA"
  ): Promise<PlatformFeature> {
    return apiFetch<PlatformFeature>(`/control/features/${encodeURIComponent(key)}/global`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async toggleOrganizationFeature(
    orgId: string,
    featureKey: string,
    enabled: boolean
  ): Promise<Organization> {
    return apiFetch<Organization>(
      `/control/organizations/${encodeURIComponent(orgId)}/features/${encodeURIComponent(featureKey)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ enabled }),
      }
    );
  }

  async getSupportIssues(filter?: SupportIssueFilter): Promise<SupportIssue[]> {
    const params = new URLSearchParams();
    if (filter?.search) params.set("search", filter.search);
    if (filter?.organizationId && filter.organizationId !== "ALL") {
      params.set("organizationId", filter.organizationId);
    }
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.priority && filter.priority !== "ALL") params.set("priority", filter.priority);
    if (filter?.category && filter.category !== "ALL") params.set("category", filter.category);
    const qs = params.toString();
    return apiFetch<SupportIssue[]>(`/control/support${qs ? `?${qs}` : ""}`);
  }

  async updateSupportIssue(
    id: string,
    status: SupportStatus,
    assignedTo?: string,
    note?: string
  ): Promise<SupportIssue> {
    return apiFetch<SupportIssue>(`/control/support/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status, assignedTo, note }),
    });
  }

  async getAuditLogs(filter?: PlatformAuditLogFilter): Promise<PlatformAuditLog[]> {
    const params = new URLSearchParams();
    if (filter?.organizationId && filter.organizationId !== "ALL") {
      params.set("organizationId", filter.organizationId);
    }
    if (filter?.action && filter.action !== "ALL") params.set("action", filter.action);
    if (filter?.search) params.set("search", filter.search);
    const qs = params.toString();
    return apiFetch<PlatformAuditLog[]>(`/control/audit-logs${qs ? `?${qs}` : ""}`);
  }
}

export { ApiControlService as MockControlService };
export const controlService: IControlService = new ApiControlService();
