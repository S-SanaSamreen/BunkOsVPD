"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, ClipboardCheck, Droplets, Fuel, Users } from "lucide-react";
import { useShell } from "@/components/layout/ShellContext";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ROUTES } from "@/lib/constants/routes";
import { formatCurrency, formatVolume } from "@/lib/utils";

export function ManagerDashboardView() {
  const { currentStation, isStationLoading } = useShell();
  const stationId = currentStation?.id;
  const fetcher = React.useCallback(
    () => stationId && stationId !== "ALL" ? dashboardService.getManagerDashboard(stationId) : Promise.reject(new Error("Select a station first.")),
    [stationId]
  );
  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(fetcher, stationId, 30000);

  if (isStationLoading) return <DashboardLoadingState variant="manager" />;
  if (!stationId || stationId === "ALL") return <p className="text-sm text-muted-foreground">Select an assigned station to view its overview.</p>;
  if (isLoading || (!data && !error)) return <DashboardLoadingState variant="manager" />;
  if (error || !data) return <DashboardErrorState onRetry={refresh} />;
  if (data.stationId !== stationId) return <DashboardLoadingState variant="manager" />;

  const shift = data.activeShift;
  const hasShift = shift.status === "Active";
  const roster = data.attendantRoster;
  const pending = (data.paymentCollections ?? []).filter(
    (item) => item.status === "Submitted" || item.status === "Under Reconciliation"
  );
  const attentionTanks = data.tanks.filter(
    (tank) => tank.status === "Critical" || tank.status === "Low"
  );
  const unmeasured = data.tanks.filter((tank) => tank.currentVolumeLitres == null);
  const alerts = [...data.alerts].sort((a, b) => {
    const rank = { critical: 0, warning: 1, info: 2, success: 3 };
    return rank[a.severity] - rank[b.severity];
  });
  const openingCount = roster.filter((person) => person.openingSubmitted).length;
  const closingCount = roster.filter((person) => person.closingSubmitted).length;

  return (
    <div className="space-y-6">
      <DashboardHeader
        title="Station overview"
        description="Shift progress, fuel stock and work that needs your attention."
        stationName={data.stationName}
        lastRefreshedAt={data.lastRefreshedAt}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        dateRangeText="Today"
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Sales today", value: data.metrics.todaySales.value, detail: "Recorded sales" },
          { label: "Fuel dispensed", value: data.metrics.fuelDispensed.value, detail: "Today’s recorded volume" },
          { label: "Fuel in tanks", value: data.metrics.openingDipStock.value, detail: "Based on tank readings" },
          { label: "Pending reviews", value: String(pending.length), detail: "Today’s submitted collections" },
        ].map((metric) => (
          <Card key={metric.label} className="min-w-0 border-border shadow-sm">
            <CardContent className="space-y-1 p-4">
              <p className="text-sm text-muted-foreground">{metric.label}</p>
              <p className="break-words text-2xl font-semibold tabular-nums tracking-tight text-foreground">{metric.value}</p>
              <p className="text-xs text-muted-foreground">{metric.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Card className="border-border">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Needs attention</CardTitle>
              </div>
              <CardDescription>Review outstanding submissions and station alerts.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border px-5 pb-3">
              {pending.length > 0 && (
                <Link href={ROUTES.MANAGER.SHIFT_RECONCILIATION} className="flex items-center gap-3 py-3 hover:text-primary">
                  <span className="rounded-md bg-amber-100 p-2 text-amber-800"><ClipboardCheck className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">Collection reviews</span>
                    <span className="text-sm text-muted-foreground">{pending.length} submitted for review</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              )}
              {attentionTanks.length > 0 && (
                <Link href={ROUTES.MANAGER.INVENTORY} className="flex items-center gap-3 py-3 hover:text-primary">
                  <span className="rounded-md bg-amber-100 p-2 text-amber-800"><Droplets className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">Fuel stock needs review</span>
                    <span className="text-sm text-muted-foreground">{attentionTanks.length} tanks marked low or critical</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              )}
              {unmeasured.length > 0 && (
                <Link href={ROUTES.MANAGER.INVENTORY} className="block py-3 text-sm hover:underline">
                  Check tank readings ({unmeasured.length}). The station total is unavailable.
                </Link>
              )}
              {alerts.slice(0, 5).map((alert) => (
                <div key={alert.id} className="flex items-start gap-3 py-3">
                  <AlertTriangle className={alert.severity === "critical" ? "mt-1 h-4 w-4 shrink-0 text-rose-600" : "mt-1 h-4 w-4 shrink-0 text-amber-600"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="break-words font-medium">{alert.title}</span>
                      <Badge variant={alert.severity === "critical" ? "destructive" : "secondary"}>{alert.severity}</Badge>
                    </div>
                    <p className="break-words text-sm text-muted-foreground">{alert.description}</p>
                    {alert.actionHref?.startsWith("/manager/") && (
                      <Link className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline" href={alert.actionHref}>
                        View details <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
              {!pending.length && !unmeasured.length && !attentionTanks.length && !alerts.length && (
                <p className="py-4 text-sm text-muted-foreground">No pending reviews or alerts in the current data.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="p-5 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base">Current shift</CardTitle>
                </div>
                <Badge variant={hasShift ? "success" : "secondary"}>{hasShift ? "Open" : "No open shift"}</Badge>
              </div>
              <CardDescription>{hasShift ? [shift.shiftCode, [shift.startTime, shift.endTime].filter(Boolean).join(" - ")].filter(Boolean).join(" / ") : "Check the shift schedule for the next assignment."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-5 pb-5">
              {hasShift && (
                <>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-3">
                    {[["Assigned", roster.length], ["Opening logged", openingCount], ["Closing logged", closingCount]].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-xl font-semibold tabular-nums">{value}</p>
                      </div>
                    ))}
                  </div>
                  {roster.length > 0 && (
                    <div className="divide-y divide-border">
                      {roster.map((person) => (
                        <div key={person.operatorId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="text-sm font-medium">{person.operatorName}</span>
                          <span className="text-xs text-muted-foreground">{person.closingSubmitted ? "Closing logged" : person.openingSubmitted ? "Opening logged" : "Opening not logged"}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              <Link href={ROUTES.MANAGER.SHIFTS} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View shifts <ArrowRight className="h-4 w-4" />
              </Link>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-base">Collections today</CardTitle>
              <CardDescription>Amounts recorded in today’s reconciliations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-5 pb-5">
              {!data.collectionMethods?.length && (
                <p className="text-sm text-muted-foreground">No payment breakdown recorded today.</p>
              )}
              {([
                ["CASH", "Cash", shift.cashCollectedAmount],
                ["UPI", "UPI / QR", shift.upiCollectedAmount],
                ["CARD", "Card / POS", shift.cardCollectedAmount],
                ["OTHER", "Other / Credit", shift.creditSalesAmount],
              ] as const).filter(([method]) => data.collectionMethods?.includes(method)).map(([, label, amount]) => (
                <div key={label} className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-semibold tabular-nums">{amount == null ? "Not recorded" : formatCurrency(amount)}</span>
                </div>
              ))}
              <Link href={ROUTES.MANAGER.SALES} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                Sales and collections <ArrowRight className="h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        </div>

        <Card className="min-w-0 border-border">
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center gap-2">
              <Fuel className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Fuel storage</CardTitle>
            </div>
            <CardDescription>Last measured fuel plus recorded deliveries and adjustments, minus fuel sold.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 px-5 pb-5">
            {data.tanks.length === 0 && <p className="text-sm text-muted-foreground">No tank records available.</p>}
            {data.tanks.map((tank) => (
              <div key={tank.id} className="space-y-2 border-b border-border pb-4 last:border-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{tank.tankName}</p>
                    <p className="text-xs text-muted-foreground">{tank.fuelGrade ?? "Fuel type not recorded"}</p>
                  </div>
                  <Badge variant={tank.status === "Critical" ? "destructive" : tank.status === "Low" ? "warning" : "secondary"}>{tank.status}</Badge>
                </div>
                {tank.percentageFull != null && (
                  <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={tank.tankName + " capacity"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={tank.percentageFull}>
                    <div className={tank.status === "Critical" ? "h-full bg-rose-600" : tank.status === "Low" ? "h-full bg-amber-500" : "h-full bg-primary"} style={{ width: tank.percentageFull + "%" }} />
                  </div>
                )}
                <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
                  <span>{tank.currentVolumeLitres == null ? "Stock unavailable" : formatVolume(tank.currentVolumeLitres)}
                    {tank.capacityLitres != null && " / " + formatVolume(tank.capacityLitres)}</span>
                  {tank.percentageFull != null && <span>{tank.percentageFull.toFixed(1)}%</span>}
                </div>
                <p className="text-xs text-muted-foreground">
                  {tank.readingDate ? "Last tank reading: " + tank.readingDate : "No tank reading recorded"}
                </p>
              </div>
            ))}
            <Link href={ROUTES.MANAGER.INVENTORY} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              View fuel inventory <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
