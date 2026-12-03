"use client";

import * as React from "react";
import {
  Organization,
  OrganizationFilter,
  OrganizationFormData,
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
  controlService,
  ControlDashboardOverview,
} from "../services/controlService";

export function useControlDashboard() {
  const [data, setData] = React.useState<ControlDashboardOverview | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const fetchDashboard = React.useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const res = await controlService.getDashboardOverview();
      setData(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load dashboard."));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    refresh: () => fetchDashboard(true),
  };
}

export function useOrganizations(filter?: OrganizationFilter) {
  const [organizations, setOrganizations] = React.useState<Organization[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const search = filter?.search;
  const status = filter?.status;
  const plan = filter?.plan;

  const fetchOrganizations = React.useCallback(async () => {
    try {
      const res = await controlService.getOrganizations({ search, status, plan });
      setOrganizations(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load organizations."));
    } finally {
      setIsLoading(false);
    }
  }, [search, status, plan]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrganizations();
  }, [fetchOrganizations]);

  const createOrganization = async (data: OrganizationFormData) => {
    const newOrg = await controlService.createOrganization(data);
    await fetchOrganizations();
    return newOrg;
  };

  const updateOrganization = async (id: string, data: Partial<OrganizationFormData>) => {
    const updated = await controlService.updateOrganization(id, data);
    await fetchOrganizations();
    return updated;
  };

  const setStatus = async (id: string, status: OrganizationStatus) => {
    const updated = await controlService.setOrganizationStatus(id, status);
    await fetchOrganizations();
    return updated;
  };

  return {
    organizations,
    isLoading,
    error,
    refetch: fetchOrganizations,
    createOrganization,
    updateOrganization,
    setStatus,
  };
}

export function usePlatformStations(filter?: PlatformStationFilter) {
  const [stations, setStations] = React.useState<PlatformStation[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const search = filter?.search;
  const organizationId = filter?.organizationId;
  const status = filter?.status;
  const city = filter?.city;

  const fetchStations = React.useCallback(async () => {
    try {
      const res = await controlService.getStations({ search, organizationId, status, city });
      setStations(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load stations."));
    } finally {
      setIsLoading(false);
    }
  }, [search, organizationId, status, city]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStations();
  }, [fetchStations]);

  return { stations, isLoading, error, refetch: fetchStations };
}

export function usePlatformUsers(filter?: PlatformUserFilter) {
  const [users, setUsers] = React.useState<PlatformUser[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const search = filter?.search;
  const organizationId = filter?.organizationId;
  const role = filter?.role;
  const status = filter?.status;

  const fetchUsers = React.useCallback(async () => {
    try {
      const res = await controlService.getUsers({ search, organizationId, role, status });
      setUsers(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load users."));
    } finally {
      setIsLoading(false);
    }
  }, [search, organizationId, role, status]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUsers();
  }, [fetchUsers]);

  const setUserStatus = async (id: string, status: "Active" | "Inactive" | "Suspended") => {
    const updated = await controlService.setUserStatus(id, status);
    await fetchUsers();
    return updated;
  };

  return { users, isLoading, error, refetch: fetchUsers, setUserStatus };
}

export function useControlSubscriptions() {
  const [plans, setPlans] = React.useState<SubscriptionPlan[]>([]);
  const [subscriptions, setSubscriptions] = React.useState<OrganizationSubscription[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const fetchSubscriptions = React.useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        controlService.getPlans(),
        controlService.getSubscriptions(),
      ]);
      setPlans(p);
      setSubscriptions(s);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load subscriptions."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const changeSubscription = async (orgId: string, planId: string) => {
    const updated = await controlService.changeOrganizationSubscription(orgId, planId);
    await fetchSubscriptions();
    return updated;
  };

  return { plans, subscriptions, isLoading, error, refetch: fetchSubscriptions, changeSubscription };
}

export function useFeatureConfiguration() {
  const [features, setFeatures] = React.useState<PlatformFeature[]>([]);
  const [organizations, setOrganizations] = React.useState<Organization[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const fetchFeatures = React.useCallback(async () => {
    try {
      const [f, o] = await Promise.all([
        controlService.getFeatures(),
        controlService.getOrganizations(),
      ]);
      setFeatures(f);
      setOrganizations(o);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load features."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFeatures();
  }, [fetchFeatures]);

  const updateGlobalStatus = async (key: string, status: "ENABLED" | "DISABLED" | "BETA") => {
    const updated = await controlService.updateGlobalFeature(key, status);
    await fetchFeatures();
    return updated;
  };

  const toggleOrgFeature = async (orgId: string, featureKey: string, enabled: boolean) => {
    const updated = await controlService.toggleOrganizationFeature(orgId, featureKey, enabled);
    await fetchFeatures();
    return updated;
  };

  return {
    features,
    organizations,
    isLoading,
    error,
    refetch: fetchFeatures,
    updateGlobalStatus,
    toggleOrgFeature,
  };
}

export function useSupportIssues(filter?: SupportIssueFilter) {
  const [issues, setIssues] = React.useState<SupportIssue[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const search = filter?.search;
  const organizationId = filter?.organizationId;
  const status = filter?.status;
  const priority = filter?.priority;
  const category = filter?.category;

  const fetchIssues = React.useCallback(async () => {
    try {
      const res = await controlService.getSupportIssues({
        search,
        organizationId,
        status,
        priority,
        category,
      });
      setIssues(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load support issues."));
    } finally {
      setIsLoading(false);
    }
  }, [search, organizationId, status, priority, category]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchIssues();
  }, [fetchIssues]);

  const updateIssue = async (
    id: string,
    status: SupportStatus,
    assignedTo?: string,
    note?: string
  ) => {
    const updated = await controlService.updateSupportIssue(id, status, assignedTo, note);
    await fetchIssues();
    return updated;
  };

  return { issues, isLoading, error, refetch: fetchIssues, updateIssue };
}

export function useControlAuditLogs(filter?: PlatformAuditLogFilter) {
  const [logs, setLogs] = React.useState<PlatformAuditLog[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  const search = filter?.search;
  const organizationId = filter?.organizationId;
  const action = filter?.action;

  const fetchLogs = React.useCallback(async () => {
    try {
      const res = await controlService.getAuditLogs({ search, organizationId, action });
      setLogs(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to load audit logs."));
    } finally {
      setIsLoading(false);
    }
  }, [search, organizationId, action]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLogs();
  }, [fetchLogs]);

  return { logs, isLoading, error, refetch: fetchLogs };
}
