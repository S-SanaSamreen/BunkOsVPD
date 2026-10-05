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
import {
  mockOrganizations,
  mockPlatformStations,
  mockPlatformUsers,
  mockSubscriptionPlans,
  mockOrganizationSubscriptions,
  mockPlatformFeatures,
  mockSupportIssues,
  mockPlatformAuditLogs,
} from "@/mocks/control/controlMockData";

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

export class MockControlService implements IControlService {
  private organizations: Organization[] = JSON.parse(JSON.stringify(mockOrganizations));
  private stations: PlatformStation[] = JSON.parse(JSON.stringify(mockPlatformStations));
  private users: PlatformUser[] = JSON.parse(JSON.stringify(mockPlatformUsers));
  private plans: SubscriptionPlan[] = JSON.parse(JSON.stringify(mockSubscriptionPlans));
  private subscriptions: OrganizationSubscription[] = JSON.parse(
    JSON.stringify(mockOrganizationSubscriptions)
  );
  private features: PlatformFeature[] = JSON.parse(JSON.stringify(mockPlatformFeatures));
  private supportIssues: SupportIssue[] = JSON.parse(JSON.stringify(mockSupportIssues));
  private auditLogs: PlatformAuditLog[] = JSON.parse(JSON.stringify(mockPlatformAuditLogs));

  private delay(ms: number = 100): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getDashboardOverview(): Promise<ControlDashboardOverview> {
    await this.delay(80);
    const activeOrgs = this.organizations.filter((o) => o.status === "Active").length;
    const trialOrgs = this.organizations.filter((o) => o.status === "Trial").length;
    const pastDueOrgs = this.organizations.filter((o) => o.subscriptionStatus === "Past Due" || o.status === "Suspended").length;
    const activeStns = this.stations.filter((s) => s.status === "Active").length;
    const activeUsrs = this.users.filter((u) => u.status === "Active").length;

    return {
      metrics: {
        totalOrganizations: this.organizations.length,
        activeOrganizations: activeOrgs,
        totalStations: this.stations.length,
        activeStations: activeStns,
        totalUsers: this.users.length,
        activeUsers: activeUsrs,
        activeSubscriptions: this.subscriptions.filter((s) => s.status === "Active").length,
        trialOrganizations: trialOrgs,
        pastDueOrganizations: pastDueOrgs,
        openSupportTickets: this.supportIssues.filter((t) => t.status !== "RESOLVED" && t.status !== "CLOSED").length,
      },
      growthTrend: [
        { label: "May", value: 3 },
        { label: "Jun", value: 5 },
        { label: "Jul", value: 6 },
        { label: "Aug", value: 7 },
        { label: "Sep", value: 8 },
        { label: "Oct", value: 8 },
      ],
      subscriptionDistribution: [
        { label: "Enterprise Tier", value: 2, formattedValue: "2 Orgs (50%)" },
        { label: "Growth Multi-Station", value: 1, formattedValue: "1 Org (25%)" },
        { label: "Starter Single", value: 1, formattedValue: "1 Org (25%)" },
      ],
      recentOrganizations: this.organizations.slice(0, 4),
      recentAuditLogs: this.auditLogs.slice(0, 5),
      recentSupportIssues: this.supportIssues.slice(0, 3),
      lastRefreshedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }

  async getOrganizations(filter?: OrganizationFilter): Promise<Organization[]> {
    await this.delay();
    let result = [...this.organizations];

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((o) => o.status === filter.status);
    }

    if (filter?.plan && filter.plan !== "ALL") {
      result = result.filter((o) => o.subscriptionPlan.toLowerCase() === filter.plan!.toLowerCase());
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          o.legalName.toLowerCase().includes(q) ||
          o.contactPerson.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    await this.delay(50);
    const org = this.organizations.find((o) => o.id === id);
    return org ? JSON.parse(JSON.stringify(org)) : null;
  }

  async createOrganization(data: OrganizationFormData): Promise<Organization> {
    await this.delay(150);
    const newId = `org-0${this.organizations.length + 1}`;
    const now = new Date().toISOString();

    const newOrg: Organization = {
      id: newId,
      name: data.name.trim(),
      legalName: data.legalName.trim() || data.name.trim(),
      contactPerson: data.contactPerson.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      status: data.status,
      subscriptionPlan: data.subscriptionPlan,
      subscriptionStatus: data.status === "Trial" ? "Trial" : "Active",
      subscriptionRenewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      stationCount: 0,
      userCount: 1,
      activeUsersCount: 1,
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      country: data.country.trim() || "India",
      timezone: data.timezone || "Asia/Kolkata",
      createdAt: now,
      lastActivityAt: now,
      enabledFeatures: ["operations", "sales", "reports"],
    };

    this.organizations.unshift(newOrg);

    // Create corresponding subscription
    const matchingPlan = this.plans.find((p) => p.name.toLowerCase().includes(data.subscriptionPlan.toLowerCase())) || this.plans[0];
    this.subscriptions.unshift({
      id: `sub-0${this.subscriptions.length + 1}`,
      organizationId: newId,
      organizationName: newOrg.name,
      planId: matchingPlan.id,
      planName: matchingPlan.name,
      status: data.status === "Trial" ? "Trial" : "Active",
      amount: matchingPlan.pricePerMonth,
      billingInterval: "MONTHLY",
      startDate: now.split("T")[0],
      renewalDate: newOrg.subscriptionRenewalDate,
      currentStationsCount: 0,
      maxStations: matchingPlan.maxStations,
      currentUsersCount: 1,
      maxUsers: matchingPlan.maxUsers,
      autoRenew: true,
    });

    // Record audit event
    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: now,
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Super Admin",
      action: "ORGANIZATION_CREATED",
      organizationId: newId,
      organizationName: newOrg.name,
      resource: "Organization",
      resourceId: newId,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `Provisioned tenant ${newOrg.name} on ${newOrg.subscriptionPlan} tier.`,
    });

    return JSON.parse(JSON.stringify(newOrg));
  }

  async updateOrganization(id: string, data: Partial<OrganizationFormData>): Promise<Organization> {
    await this.delay(100);
    const org = this.organizations.find((o) => o.id === id);
    if (!org) throw new Error("Organization not found.");

    if (data.name) org.name = data.name.trim();
    if (data.legalName) org.legalName = data.legalName.trim();
    if (data.contactPerson) org.contactPerson = data.contactPerson.trim();
    if (data.email) org.email = data.email.trim();
    if (data.phone) org.phone = data.phone.trim();
    if (data.address) org.address = data.address.trim();
    if (data.city) org.city = data.city.trim();
    if (data.state) org.state = data.state.trim();
    if (data.status) org.status = data.status;
    if (data.subscriptionPlan) org.subscriptionPlan = data.subscriptionPlan;
    org.lastActivityAt = new Date().toISOString();

    return JSON.parse(JSON.stringify(org));
  }

  async setOrganizationStatus(id: string, status: OrganizationStatus): Promise<Organization> {
    await this.delay(100);
    const org = this.organizations.find((o) => o.id === id);
    if (!org) throw new Error("Organization not found.");

    org.status = status;
    org.lastActivityAt = new Date().toISOString();

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Super Admin",
      action: `ORGANIZATION_STATUS_${status.toUpperCase()}`,
      organizationId: id,
      organizationName: org.name,
      resource: "Organization",
      resourceId: id,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `Updated tenant status to ${status}.`,
    });

    return JSON.parse(JSON.stringify(org));
  }

  async getStations(filter?: PlatformStationFilter): Promise<PlatformStation[]> {
    await this.delay();
    let result = [...this.stations];

    if (filter?.organizationId && filter.organizationId !== "ALL") {
      result = result.filter((s) => s.organizationId === filter.organizationId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((s) => s.status === filter.status);
    }

    if (filter?.city && filter.city !== "ALL") {
      result = result.filter((s) => s.city.toLowerCase() === filter.city!.toLowerCase());
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.organizationName.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async getUsers(filter?: PlatformUserFilter): Promise<PlatformUser[]> {
    await this.delay();
    let result = [...this.users];

    if (filter?.organizationId && filter.organizationId !== "ALL") {
      result = result.filter((u) => u.organizationId === filter.organizationId);
    }

    if (filter?.role && filter.role !== "ALL") {
      result = result.filter((u) => u.role === filter.role);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((u) => u.status === filter.status);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.organizationName.toLowerCase().includes(q) ||
          u.phone.includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async setUserStatus(id: string, status: "Active" | "Inactive" | "Suspended"): Promise<PlatformUser> {
    await this.delay(100);
    const user = this.users.find((u) => u.id === id);
    if (!user) throw new Error("User not found.");

    user.status = status;

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Super Admin",
      action: `USER_STATUS_${status.toUpperCase()}`,
      organizationId: user.organizationId,
      organizationName: user.organizationName,
      resource: "PlatformUser",
      resourceId: id,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `Modified user ${user.name} status to ${status}.`,
    });

    return JSON.parse(JSON.stringify(user));
  }

  async getPlans(): Promise<SubscriptionPlan[]> {
    await this.delay(50);
    return JSON.parse(JSON.stringify(this.plans));
  }

  async getSubscriptions(): Promise<OrganizationSubscription[]> {
    await this.delay(50);
    return JSON.parse(JSON.stringify(this.subscriptions));
  }

  async changeOrganizationSubscription(orgId: string, planId: string): Promise<OrganizationSubscription> {
    await this.delay(150);
    const sub = this.subscriptions.find((s) => s.organizationId === orgId);
    const plan = this.plans.find((p) => p.id === planId);
    if (!sub || !plan) throw new Error("Subscription or plan not found.");

    sub.planId = plan.id;
    sub.planName = plan.name;
    sub.amount = plan.pricePerMonth;
    sub.maxStations = plan.maxStations;
    sub.maxUsers = plan.maxUsers;
    sub.status = "Active";

    // Also update org
    const org = this.organizations.find((o) => o.id === orgId);
    if (org) {
      org.subscriptionPlan = plan.code === "starter" ? "Starter" : plan.code === "growth" ? "Growth" : "Enterprise";
      org.subscriptionStatus = "Active";
    }

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Super Admin",
      action: "SUBSCRIPTION_PLAN_CHANGED",
      organizationId: orgId,
      organizationName: sub.organizationName,
      resource: "Subscription",
      resourceId: sub.id,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `Upgraded/modified subscription to ${plan.name}.`,
    });

    return JSON.parse(JSON.stringify(sub));
  }

  async getFeatures(): Promise<PlatformFeature[]> {
    await this.delay(50);
    return JSON.parse(JSON.stringify(this.features));
  }

  async updateGlobalFeature(key: string, status: "ENABLED" | "DISABLED" | "BETA"): Promise<PlatformFeature> {
    await this.delay(100);
    const feat = this.features.find((f) => f.key === key);
    if (!feat) throw new Error("Feature not found.");

    feat.globalStatus = status;
    feat.updatedAt = new Date().toISOString();

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Super Admin",
      action: `FEATURE_GLOBAL_STATUS_${status}`,
      resource: "PlatformFeature",
      resourceId: key,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `Changed global flag status for ${feat.name} to ${status}.`,
    });

    return JSON.parse(JSON.stringify(feat));
  }

  async toggleOrganizationFeature(orgId: string, featureKey: string, enabled: boolean): Promise<Organization> {
    await this.delay(100);
    const org = this.organizations.find((o) => o.id === orgId);
    if (!org) throw new Error("Organization not found.");

    if (enabled) {
      if (!org.enabledFeatures.includes(featureKey)) {
        org.enabledFeatures.push(featureKey);
      }
    } else {
      org.enabledFeatures = org.enabledFeatures.filter((k) => k !== featureKey);
    }

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Super Admin",
      action: enabled ? "FEATURE_OVERRIDE_ENABLED" : "FEATURE_OVERRIDE_DISABLED",
      organizationId: orgId,
      organizationName: org.name,
      resource: "FeatureOverride",
      resourceId: featureKey,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `${enabled ? "Enabled" : "Disabled"} feature override ${featureKey} for ${org.name}.`,
    });

    return JSON.parse(JSON.stringify(org));
  }

  async getSupportIssues(filter?: SupportIssueFilter): Promise<SupportIssue[]> {
    await this.delay();
    let result = [...this.supportIssues];

    if (filter?.organizationId && filter.organizationId !== "ALL") {
      result = result.filter((i) => i.organizationId === filter.organizationId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((i) => i.status === filter.status);
    }

    if (filter?.priority && filter.priority !== "ALL") {
      result = result.filter((i) => i.priority === filter.priority);
    }

    if (filter?.category && filter.category !== "ALL") {
      result = result.filter((i) => i.category === filter.category);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (i) =>
          i.subject.toLowerCase().includes(q) ||
          i.id.toLowerCase().includes(q) ||
          i.organizationName.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q)
      );
    }

    return JSON.parse(JSON.stringify(result));
  }

  async updateSupportIssue(
    id: string,
    status: SupportStatus,
    assignedTo?: string,
    note?: string
  ): Promise<SupportIssue> {
    await this.delay(100);
    const ticket = this.supportIssues.find((t) => t.id === id);
    if (!ticket) throw new Error("Ticket not found.");

    ticket.status = status;
    if (assignedTo) ticket.assignedTo = assignedTo;
    ticket.updatedAt = new Date().toISOString();

    if (note && note.trim()) {
      if (!ticket.internalNotes) ticket.internalNotes = [];
      ticket.internalNotes.unshift({
        id: `note-${Date.now()}`,
        author: "Control Admin",
        text: note.trim(),
        createdAt: new Date().toISOString(),
      });
    }

    this.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: "Control Admin",
      actorEmail: "admin@bunkos.com",
      actorRole: "Support Agent",
      action: `SUPPORT_TICKET_STATUS_${status}`,
      organizationId: ticket.organizationId,
      organizationName: ticket.organizationName,
      resource: "SupportTicket",
      resourceId: id,
      result: "SUCCESS",
      ipAddress: "127.0.0.1",
      details: `Updated support issue ${id} to ${status}.`,
    });

    return JSON.parse(JSON.stringify(ticket));
  }

  async getAuditLogs(filter?: PlatformAuditLogFilter): Promise<PlatformAuditLog[]> {
    await this.delay();
    let result = [...this.auditLogs];

    if (filter?.organizationId && filter.organizationId !== "ALL") {
      result = result.filter((l) => l.organizationId === filter.organizationId);
    }

    if (filter?.action && filter.action !== "ALL") {
      result = result.filter((l) => l.action.toLowerCase().includes(filter.action!.toLowerCase()));
    }

    if (filter?.result && filter.result !== "ALL") {
      result = result.filter((l) => l.result === filter.result);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.actor.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q) ||
          (l.organizationName && l.organizationName.toLowerCase().includes(q))
      );
    }

    return JSON.parse(JSON.stringify(result));
  }
}

export const controlService: IControlService = new MockControlService();
