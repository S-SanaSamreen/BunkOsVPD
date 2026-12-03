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
import { apiClient, buildQueryString } from "@/lib/api/client";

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
  subscriptionDistribution: Array<{
    label: string;
    value: number;
    formattedValue: string;
  }>;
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
  updateOrganization(
    id: string,
    data: Partial<OrganizationFormData>
  ): Promise<Organization>;
  setOrganizationStatus(id: string, status: OrganizationStatus): Promise<Organization>;
  getStations(filter?: PlatformStationFilter): Promise<PlatformStation[]>;
  getUsers(filter?: PlatformUserFilter): Promise<PlatformUser[]>;
  setUserStatus(
    id: string,
    status: "Active" | "Inactive" | "Suspended"
  ): Promise<PlatformUser>;
  getPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptions(): Promise<OrganizationSubscription[]>;
  changeOrganizationSubscription(
    orgId: string,
    planId: string
  ): Promise<OrganizationSubscription>;
  getFeatures(): Promise<PlatformFeature[]>;
  updateGlobalFeature(
    key: string,
    status: "ENABLED" | "DISABLED" | "BETA"
  ): Promise<PlatformFeature>;
  toggleOrganizationFeature(
    orgId: string,
    featureKey: string,
    enabled: boolean
  ): Promise<Organization>;
  getSupportIssues(filter?: SupportIssueFilter): Promise<SupportIssue[]>;
  updateSupportIssue(
    id: string,
    status: SupportStatus,
    assignedTo?: string,
    note?: string
  ): Promise<SupportIssue>;
  getAuditLogs(filter?: PlatformAuditLogFilter): Promise<PlatformAuditLog[]>;
}

export class FastAPIControlService implements IControlService {
  async getDashboardOverview(): Promise<ControlDashboardOverview> {
    return apiClient.get<ControlDashboardOverview>("/control/dashboard");
  }

  async getOrganizations(filter?: OrganizationFilter): Promise<Organization[]> {
    return apiClient.get<Organization[]>(
      `/control/organizations${buildQueryString({
        search: filter?.search,
        status: filter?.status,
        plan: filter?.plan,
      })}`
    );
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    try {
      return await apiClient.get<Organization>(`/control/organizations/${id}`);
    } catch {
      return null;
    }
  }

  async createOrganization(data: OrganizationFormData): Promise<Organization> {
    return apiClient.post<Organization>("/control/organizations", data);
  }

  async updateOrganization(
    id: string,
    data: Partial<OrganizationFormData>
  ): Promise<Organization> {
    return apiClient.patch<Organization>(`/control/organizations/${id}`, data);
  }

  async setOrganizationStatus(
    id: string,
    status: OrganizationStatus
  ): Promise<Organization> {
    return apiClient.patch<Organization>(`/control/organizations/${id}/status`, {
      status,
    });
  }

  async getStations(filter?: PlatformStationFilter): Promise<PlatformStation[]> {
    return apiClient.get<PlatformStation[]>(
      `/control/stations${buildQueryString({
        search: filter?.search,
        organizationId: filter?.organizationId,
        status: filter?.status,
        city: filter?.city,
      })}`
    );
  }

  async getUsers(filter?: PlatformUserFilter): Promise<PlatformUser[]> {
    return apiClient.get<PlatformUser[]>(
      `/control/users${buildQueryString({
        search: filter?.search,
        organizationId: filter?.organizationId,
        role: filter?.role,
        status: filter?.status,
      })}`
    );
  }

  async setUserStatus(
    id: string,
    status: "Active" | "Inactive" | "Suspended"
  ): Promise<PlatformUser> {
    return apiClient.patch<PlatformUser>(`/control/users/${id}/status`, { status });
  }

  async getPlans(): Promise<SubscriptionPlan[]> {
    return apiClient.get<SubscriptionPlan[]>("/control/subscriptions/plans");
  }

  async getSubscriptions(): Promise<OrganizationSubscription[]> {
    return apiClient.get<OrganizationSubscription[]>("/control/subscriptions");
  }

  async changeOrganizationSubscription(
    orgId: string,
    planId: string
  ): Promise<OrganizationSubscription> {
    return apiClient.patch<OrganizationSubscription>(`/control/subscriptions/${orgId}`, {
      planId,
    });
  }

  async getFeatures(): Promise<PlatformFeature[]> {
    return apiClient.get<PlatformFeature[]>("/control/features");
  }

  async updateGlobalFeature(
    key: string,
    status: "ENABLED" | "DISABLED" | "BETA"
  ): Promise<PlatformFeature> {
    return apiClient.patch<PlatformFeature>(`/control/features/${key}`, { status });
  }

  async toggleOrganizationFeature(
    orgId: string,
    featureKey: string,
    enabled: boolean
  ): Promise<Organization> {
    return apiClient.patch<Organization>(
      `/control/organizations/${orgId}/features/${featureKey}`,
      { enabled }
    );
  }

  async getSupportIssues(filter?: SupportIssueFilter): Promise<SupportIssue[]> {
    return apiClient.get<SupportIssue[]>(
      `/control/support-issues${buildQueryString({
        search: filter?.search,
        organizationId: filter?.organizationId,
        status: filter?.status,
        priority: filter?.priority,
        category: filter?.category,
      })}`
    );
  }

  async updateSupportIssue(
    id: string,
    status: SupportStatus,
    assignedTo?: string,
    note?: string
  ): Promise<SupportIssue> {
    return apiClient.patch<SupportIssue>(`/control/support-issues/${id}`, {
      status,
      assignedTo,
      note,
    });
  }

  async getAuditLogs(filter?: PlatformAuditLogFilter): Promise<PlatformAuditLog[]> {
    return apiClient.get<PlatformAuditLog[]>(
      `/control/audit-logs${buildQueryString({
        search: filter?.search,
        organizationId: filter?.organizationId,
        action: filter?.action,
        result: filter?.result,
      })}`
    );
  }
}

export const controlService: IControlService = new FastAPIControlService();
