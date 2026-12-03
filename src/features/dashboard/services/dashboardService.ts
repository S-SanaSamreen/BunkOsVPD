import {
  DealerDashboardData,
  ManagerDashboardData,
  AttendantDashboardData,
  ControlDashboardData,
} from "@/types/dashboard";
import { apiClient, buildQueryString } from "@/lib/api/client";
import type { ControlDashboardOverview } from "@/features/control/services/controlService";

export interface IDashboardService {
  getDealerDashboard(stationId?: string): Promise<DealerDashboardData>;
  getManagerDashboard(stationId?: string): Promise<ManagerDashboardData>;
  getAttendantDashboard(operatorId?: string): Promise<AttendantDashboardData>;
  getControlDashboard(): Promise<ControlDashboardData>;
}

export class FastAPIDashboardService implements IDashboardService {
  async getDealerDashboard(stationId?: string): Promise<DealerDashboardData> {
    return apiClient.get<DealerDashboardData>(
      `/dashboard/dealer${buildQueryString({ stationId })}`
    );
  }

  async getManagerDashboard(stationId?: string): Promise<ManagerDashboardData> {
    return apiClient.get<ManagerDashboardData>(
      `/dashboard/manager${buildQueryString({ stationId })}`
    );
  }

  async getAttendantDashboard(_operatorId?: string): Promise<AttendantDashboardData> {
    return apiClient.get<AttendantDashboardData>("/dashboard/attendant");
  }

  async getControlDashboard(): Promise<ControlDashboardData> {
    const overview = await apiClient.get<ControlDashboardOverview>("/control/dashboard");
    return {
      metrics: {
        activeDealers: {
          id: "activeDealers",
          title: "Active Organizations",
          value: String(overview.metrics.activeOrganizations),
          rawNumericValue: overview.metrics.activeOrganizations,
          secondaryValue: `${overview.metrics.totalOrganizations} total`,
        },
        connectedStations: {
          id: "connectedStations",
          title: "Connected Stations",
          value: String(overview.metrics.activeStations),
          rawNumericValue: overview.metrics.activeStations,
          secondaryValue: `${overview.metrics.totalStations} total`,
        },
        totalPlatformUsers: {
          id: "totalPlatformUsers",
          title: "Platform Users",
          value: String(overview.metrics.totalUsers),
          rawNumericValue: overview.metrics.totalUsers,
          secondaryValue: `${overview.metrics.activeUsers} active`,
        },
        activeSubscriptions: {
          id: "activeSubscriptions",
          title: "Active Subscriptions",
          value: String(overview.metrics.activeSubscriptions),
          rawNumericValue: overview.metrics.activeSubscriptions,
          secondaryValue: `${overview.metrics.trialOrganizations} in trial`,
        },
        dailyTelemetryEvents: {
          id: "dailyTelemetryEvents",
          title: "Platform Audit Events",
          value: String(overview.recentAuditLogs.length),
          rawNumericValue: overview.recentAuditLogs.length,
        },
        openSupportIssues: {
          id: "openSupportIssues",
          title: "Open Support Tickets",
          value: String(overview.metrics.openSupportTickets),
          rawNumericValue: overview.metrics.openSupportTickets,
        },
      },
      platformGrowthTrend: overview.growthTrend.map((p) => ({
        label: p.label,
        value: p.value,
      })),
      subscriptionTierBreakdown: overview.subscriptionDistribution.map((p) => ({
        label: p.label,
        value: p.value,
        formattedValue: p.formattedValue,
      })),
      recentDealers: overview.recentOrganizations.map((org) => ({
        id: org.id,
        orgName: org.name,
        ownerName: org.contactPerson,
        stationsCount: org.stationCount,
        plan:
          org.subscriptionPlan === "Growth"
            ? "Standard"
            : org.subscriptionPlan,
        status: (
          org.status === "Active"
            ? "Active"
            : org.status === "Trial"
              ? "Pending"
              : "Inactive"
        ) as "Active" | "Pending" | "Inactive",
        joinedAt: org.createdAt,
      })),
      alerts: overview.recentSupportIssues.slice(0, 5).map((issue) => ({
        id: issue.id,
        title: issue.subject,
        description: issue.description,
        severity:
          issue.priority === "CRITICAL"
            ? "critical"
            : issue.priority === "HIGH"
              ? "warning"
              : "info",
        category: "system",
        timestamp: issue.createdAt,
        stationId: undefined,
        stationName: issue.organizationName,
      })),
      auditLogs: overview.recentAuditLogs.map((log) => ({
        id: log.id,
        title: log.action,
        description: log.details,
        actorName: log.actor,
        actorRole: log.actorRole,
        timestamp: log.timestamp,
        type: "audit",
        status: (log.result === "SUCCESS" ? "Completed" : "Failed") as "Completed" | "Failed",
      })),
      lastRefreshedAt: overview.lastRefreshedAt,
    };
  }
}

export const dashboardService: IDashboardService = new FastAPIDashboardService();
