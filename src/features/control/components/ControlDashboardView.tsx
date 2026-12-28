"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Fuel,
  Users,
  Layers,
  AlertTriangle,
  Headphones,
  ChevronRight,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { useControlDashboard } from "../hooks/useControl";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MetricCard } from "@/components/common/MetricCard";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { DashboardChartCard } from "@/components/dashboard/DashboardChartCard";

export function ControlDashboardView() {
  const { data, isLoading, isRefreshing, error, refresh } = useControlDashboard();

  if (isLoading && !data) {
    return <DashboardLoadingState variant="platform" />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  const { metrics } = data;

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header with Platform Badge */}
      <DashboardHeader
        title="Platform Overview"
        description="Review organizations, connected stations, subscriptions and support requests"
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        actions={
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  <span>Open Issues</span>
                  {data.recentSupportIssues.length > 0 && (
                    <Badge variant="warning" size="sm" className="px-1.5 py-0 text-[10px]">
                      {data.recentSupportIssues.length}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-border bg-muted/30">
                  <span className="text-xs font-semibold">Action Items &amp; Open Issues</span>
                  <Link href="/control/support" className="text-xs text-primary hover:underline flex items-center gap-0.5">
                    Queue <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                  {data.recentSupportIssues.slice(0, 5).map((issue) => (
                    <Link
                      key={issue.id}
                      href="/control/support"
                      className="block p-3 hover:bg-muted/40 transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-xs bg-muted px-1.5 py-0.5 rounded border border-border">
                          {issue.id}
                        </span>
                        <Badge
                          variant={issue.priority === "CRITICAL" ? "destructive" : "warning"}
                          size="sm"
                          className="text-[10px] py-0 px-1.5"
                        >
                          {issue.priority}
                        </Badge>
                      </div>
                      <p className="text-xs font-semibold text-foreground truncate">{issue.subject}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {issue.organizationName} • {issue.category}
                      </p>
                    </Link>
                  ))}
                  {data.recentSupportIssues.length === 0 && (
                    <p className="p-4 text-center text-xs text-muted-foreground">No open issues.</p>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Security Audits</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-border bg-muted/30">
                  <span className="text-xs font-semibold">Platform Security Audits</span>
                  <Link href="/control/audit-logs" className="text-xs text-primary hover:underline flex items-center gap-0.5">
                    Logs <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                  {data.recentAuditLogs.slice(0, 5).map((log) => (
                    <Link
                      key={log.id}
                      href="/control/audit-logs"
                      className="block p-3 hover:bg-muted/40 transition-colors space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-mono">{log.actor}</span>
                        <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <p className="font-semibold text-foreground text-xs">{log.action}</p>
                      <p className="text-xs text-muted-foreground truncate">{log.details}</p>
                    </Link>
                  ))}
                  {data.recentAuditLogs.length === 0 && (
                    <p className="p-4 text-center text-xs text-muted-foreground">No recent audits.</p>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <Badge variant="secondary" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs border-border hidden sm:inline-flex">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>SaaS Platform Control</span>
            </Badge>
          </div>
        }
      />

      {/* 2. Top-Level Platform KPIs (5 Columns — removed redundant Active Orgs card) */}
      <div className="space-y-2">
        <h2 className="text-xs font-semibold tracking-normal text-muted-foreground">
          Platform Scale &amp; Connectivity
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {/* Organizations */}
          <Link href="/control/organizations" className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <MetricCard
              title="Organizations"
              value={metrics.totalOrganizations}
              secondaryValue={`${metrics.activeOrganizations} Active · ${metrics.trialOrganizations} Trial`}
              badge={{ text: "Multi-Tenant", variant: "info" }}
              icon={<Building2 className="h-4 w-4 text-primary" />}
              className="h-full hover:border-primary/40 transition-colors cursor-pointer"
            />
          </Link>

          {/* Stations */}
          <Link href="/control/stations" className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <MetricCard
              title="Connected Stations"
              value={metrics.totalStations}
              secondaryValue={`${metrics.activeStations} Active Nodes`}
              icon={<Fuel className="h-4 w-4 text-primary" />}
              className="h-full hover:border-primary/40 transition-colors cursor-pointer"
            />
          </Link>

          {/* Platform Users */}
          <Link href="/control/users" className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <MetricCard
              title="Platform Users"
              value={metrics.totalUsers}
              secondaryValue={`${metrics.activeUsers} Active Accounts`}
              icon={<Users className="h-4 w-4 text-primary" />}
              className="h-full hover:border-primary/40 transition-colors cursor-pointer"
            />
          </Link>

          {/* Subscriptions */}
          <Link href="/control/subscriptions" className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <MetricCard
              title="Paid Subscriptions"
              value={metrics.activeSubscriptions}
              secondaryValue={`${metrics.pastDueOrganizations} Past Due`}
              badge={metrics.pastDueOrganizations > 0 ? { text: "1 Action", variant: "warning" } : undefined}
              icon={<Layers className="h-4 w-4 text-primary" />}
              className="h-full hover:border-primary/40 transition-colors cursor-pointer"
            />
          </Link>

          {/* Support Tickets */}
          <Link href="/control/support" className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <MetricCard
              title="Open Tickets"
              value={metrics.openSupportTickets}
              icon={<Headphones className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
              className="h-full hover:border-primary/40 transition-colors cursor-pointer"
            />
          </Link>
        </div>
      </div>

      {/* 3. Growth & Subscription Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DashboardChartCard
            title="Connected stations"
            description="Cumulative stations over the last 6 months"
            data={data.growthTrend}
            type="area"
            valueSuffix=" Stations"
          />
        </div>

        <div>
          <DashboardChartCard
            title="Subscription Tier Breakdown"
            description="Active billing plans by customer volume."
            data={data.subscriptionDistribution}
            type="bar"
            valueSuffix=" Orgs"
            height={160}
          />
        </div>
      </div>
    </div>
  );
}
