"use client";

import * as React from "react";
import Link from "next/link";
import { useShell } from "@/components/layout/ShellContext";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardMetricGrid } from "@/components/dashboard/DashboardMetricGrid";
import { DashboardChartCard } from "@/components/dashboard/DashboardChartCard";
import { DashboardAlertList } from "@/components/dashboard/DashboardAlertList";
import { DashboardActivityList } from "@/components/dashboard/DashboardActivityList";
import { TankStatusCard } from "@/components/dashboard/DashboardStatusCard";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { ManagerDomainOverviewCards } from "./ManagerDomainOverviewCards";
import { ManagerLubricantsSummaryWidget } from "@/features/lubricants/components/ManagerLubricantsSummaryWidget";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/StatusBadge";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  CheckCircle2,
  Clock,
  Gauge,
  FileCheck2,
  Wrench,
  AlertTriangle,
  CheckSquare,
  Layers,
  BarChart3,
  ChevronRight,
  ExternalLink,
  Ruler,
  IndianRupee,
  Package,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { ROUTES } from "@/lib/constants/routes";

export function ManagerDashboardView() {
  const { currentStation } = useShell();

  const fetcher = React.useCallback(
    () => dashboardService.getManagerDashboard(currentStation?.id),
    [currentStation?.id]
  );

  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(
    fetcher,
    currentStation?.id
  );

  if (isLoading) {
    return <DashboardLoadingState />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  const kpis = [
    data.metrics.todaySales,
    data.metrics.fuelDispensed,
    data.metrics.openingDipStock,
    data.metrics.activeAttendants,
    data.metrics.cashReconciled,
    data.metrics.dipVariance,
  ];

  const quickActions = [
    { label: "Dip Readings", href: ROUTES.MANAGER.DIP_READINGS, icon: Ruler },
    { label: "Price Update", href: ROUTES.MANAGER.FUEL_PRICES, icon: IndianRupee },
    { label: "Dispensers", href: ROUTES.MANAGER.DISPENSERS, icon: Gauge },
    { label: "Lubricants", href: ROUTES.MANAGER.LUBRICANTS, icon: Package },
    { label: "Compliance", href: ROUTES.MANAGER.COMPLIANCE, icon: FileCheck2 },
    { label: "Maintenance", href: ROUTES.MANAGER.MAINTENANCE, icon: Wrench },
    { label: "Variances", href: ROUTES.MANAGER.VARIANCES, icon: AlertTriangle },
    { label: "Verification", href: ROUTES.MANAGER.VERIFICATION, icon: CheckSquare },
    { label: "Reports", href: ROUTES.MANAGER.REPORTS, icon: Layers },
    { label: "Pump Attendants", href: ROUTES.MANAGER.ATTENDANTS, icon: Users },
  ];

  return (
    <div className="space-y-6 select-none">
      {/* 1. Header with Active Shift Banner */}
      <DashboardHeader
        title="Station Manager Operations Terminal"
        description="Shift coordination, physical dip measurements, meter variance audit, and attendant verification."
        stationName={data.stationName}
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        actions={
          <Badge variant="default" size="sm" className="gap-1.5 px-3 py-1 font-semibold text-xs bg-primary">
            <Clock className="h-3.5 w-3.5" />
            <span>{data.activeShift.shiftCode} Active</span>
          </Badge>
        }
      />

      {/* 2. Quick Actions Toolbar */}
      <div className="bg-card p-3 rounded-lg border border-border shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2 px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Operational Quick Actions
          </span>
          <span className="text-[10px] text-muted-foreground">
            Direct navigation across station modules
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-5 gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.label}
                variant="outline"
                size="sm"
                asChild
                className="h-9 px-3 text-xs justify-start gap-2 bg-background hover:bg-muted/60 transition-colors whitespace-nowrap overflow-hidden"
              >
                <Link href={action.href}>
                  <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="truncate" title={action.label}>{action.label}</span>
                </Link>
              </Button>
            );
          })}
        </div>
      </div>

      {/* 3. Top Metric KPI Grid */}
      <DashboardMetricGrid metrics={kpis} columns={6} />

      {/* 4. Domain Operations Overview Cards */}
      <ManagerDomainOverviewCards stationId={currentStation?.id || data.stationId} />

      {/* 4.5 Lubricants & Additives Sales Handover (from Pump Attendants) */}
      <ManagerLubricantsSummaryWidget stationId={currentStation?.id || data.stationId} />

      {/* 5. Hourly Dispense Rate & Tank Stock Gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Delivery Progression & Sales Trends
              </span>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild className="h-7 text-xs gap-1">
                  <Link href={ROUTES.MANAGER.REPORTS}>
                    <span>Full Reports</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" asChild className="h-7 text-xs gap-1">
                  <Link href={ROUTES.MANAGER.ANALYTICS}>
                    <span>Analytics</span>
                    <BarChart3 className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </div>

            <DashboardChartCard
              title="Hourly Fuel Dispense Rate (Litres)"
              description="Real-time delivery volume progression across active dispenser bays."
              data={data.hourlyDispenseTrend}
              type="area"
              valueSuffix=" L"
            />
          </div>

          {/* Attendant Shift Roster Table */}
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold text-foreground">
                    On-Duty Pump Attendant Roster
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" size="sm" className="font-mono text-[10px]">
                    {data.attendantRoster.length} Operators Assigned
                  </Badge>
                  <Button variant="ghost" size="sm" asChild className="h-6 px-1.5 text-[11px] gap-1">
                    <Link href={ROUTES.MANAGER.ATTENDANTS}>
                      <span>Roster</span>
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Assigned dispenser bays, meter submission status, and cash collected.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Attendant / Bay</TableHead>
                    <TableHead>Assigned Nozzles</TableHead>
                    <TableHead className="text-center">Opening Meter</TableHead>
                    <TableHead className="text-center">Closing Meter</TableHead>
                    <TableHead className="text-right">Cash Handover</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.attendantRoster.map((op) => (
                    <TableRow key={op.operatorId}>
                      <TableCell className="font-medium text-xs">
                        <div>
                          <p className="font-semibold text-foreground">{op.operatorName}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">{op.bay}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {op.nozzles}
                      </TableCell>
                      <TableCell className="text-center">
                        {op.openingSubmitted ? (
                          <Badge variant="success" size="sm" className="text-[10px]">
                            <CheckCircle2 className="h-3 w-3 mr-0.5" /> Logged
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm" className="text-[10px]">Pending</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {op.closingSubmitted ? (
                          <Badge variant="success" size="sm" className="text-[10px]">Submitted</Badge>
                        ) : (
                          <Badge variant="neutral" size="sm" className="text-[10px]">In Progress</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums font-bold">
                        {formatCurrency(op.cashCollected)}
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={op.status} size="sm" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Tank Storage & Operational Alerts */}
        <div className="space-y-6">
          <TankStatusCard tanks={data.tanks} />

          <DashboardAlertList
            title="Shift Operational Alerts"
            description="Immediate action items for current station shift."
            alerts={data.alerts}
          />

          <DashboardActivityList
            title="Shift Event Timeline"
            description="Verified audit events during Shift A."
            activities={data.recentActivities}
          />
        </div>
      </div>
    </div>
  );
}
