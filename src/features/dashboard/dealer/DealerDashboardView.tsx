"use client";

import * as React from "react";
import { useShell } from "@/components/layout/ShellContext";
import { useDashboardData } from "@/features/dashboard/hooks/useDashboardData";
import { dashboardService } from "@/features/dashboard/services/dashboardService";
import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { DashboardErrorState } from "@/components/dashboard/DashboardErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, Calendar, RefreshCw, DollarSign } from "lucide-react";

import { DealerRevenueSummaryCards } from "./DealerRevenueSummaryCards";
import { DealerSalesPerformanceCards } from "./DealerSalesPerformanceCards";
import { DealerRevenueTrendCard } from "./DealerRevenueTrendCard";
import { DealerStationRevenueTable } from "./DealerStationRevenueTable";
import { DealerFuelRevenueBreakdown } from "./DealerFuelRevenueBreakdown";
import { DealerPaymentCollectionSummary } from "./DealerPaymentCollectionSummary";
import { DealerTopStationsRank } from "./DealerTopStationsRank";
import { DealerRevenueAlerts } from "./DealerRevenueAlerts";

export function DealerDashboardView() {
  const { stations } = useShell();
  const [selectedStationId, setSelectedStationId] = React.useState<string>("ALL");

  const fetcher = React.useCallback(
    () => dashboardService.getDealerDashboard(selectedStationId === "ALL" ? undefined : selectedStationId),
    [selectedStationId]
  );

  const { data, isLoading, isRefreshing, error, refresh } = useDashboardData(
    fetcher,
    selectedStationId
  );

  if (isLoading && !data) {
    return <DashboardLoadingState />;
  }

  if (error || !data) {
    return <DashboardErrorState onRetry={refresh} />;
  }

  // Check if revenue data exists
  const hasRevenueData = Boolean(
    data.revenueMetrics ||
    (data.metrics.totalSales.rawNumericValue && data.metrics.totalSales.rawNumericValue > 0)
  );

  if (!hasRevenueData) {
    return (
      <EmptyState
        icon={DollarSign}
        title="No revenue data available"
        description="There are currently no recorded sales or revenue transactions for this organization."
        actionLabel="Refresh Data"
        onAction={refresh}
      />
    );
  }

  const selectedStationName =
    selectedStationId === "ALL"
      ? "All Fuel Stations"
      : stations.find((s) => s.id === selectedStationId)?.name || "Selected Station";

  return (
    <div className="space-y-6 select-none pb-8">
      {/* 1. Header with Business Overview & Station Selector */}
      <div className="flex flex-col gap-3 pb-5 border-b border-border/70 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Business Revenue & Performance
            </h1>
            <Badge variant="outline" size="sm" className="gap-1 font-medium bg-card">
              <Building2 className="h-3 w-3 text-primary" />
              <span>{selectedStationName}</span>
            </Badge>
            <Badge variant="secondary" size="sm" className="gap-1 font-medium">
              <Calendar className="h-3 w-3 text-muted-foreground" />
              <span>Today (Live)</span>
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Executive revenue analytics, sales velocity, multi-station comparison, and financial insights.
          </p>
        </div>

        {/* Action Controls & Station Selector */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {/* Station Filter Dropdown */}
          <div className="w-[200px]">
            <Select value={selectedStationId} onValueChange={setSelectedStationId}>
              <SelectTrigger className="h-8 text-xs bg-card">
                <SelectValue placeholder="Filter Station" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Fuel Stations (Consolidated)</SelectItem>
                {stations.map((stn) => (
                  <SelectItem key={stn.id} value={stn.id}>
                    {stn.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {data.lastRefreshedAt && (
            <span className="text-[11px] text-muted-foreground hidden lg:inline font-mono">
              Updated {data.lastRefreshedAt}
            </span>
          )}

          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs gap-1"
            onClick={refresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{isRefreshing ? "Refreshing..." : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {/* 2. REVENUE SUMMARY (Top-level KPI Cards) */}
      <DealerRevenueSummaryCards metrics={data.revenueMetrics} />

      {/* 3. REVENUE TREND & TOP PERFORMING STATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Large Revenue Chart (2 Columns on Desktop) */}
        <div className="lg:col-span-2">
          <DealerRevenueTrendCard
            trendByRange={data.revenueTrendByRange}
            fallbackData={data.salesTrend}
            className="border-border bg-card shadow-xs h-full"
          />
        </div>

        {/* Top Performing Stations Leaderboard (1 Column on Desktop) */}
        <div>
          <DealerTopStationsRank
            rankings={data.stationRankings}
            onSelectStation={(id) => setSelectedStationId(id)}
            className="border-border bg-card shadow-xs h-full"
          />
        </div>
      </div>

      {/* 4. SALES PERFORMANCE (Gross, Net, Transactions, Average Ticket) */}
      <DealerSalesPerformanceCards metrics={data.salesMetrics} />

      {/* 5. REVENUE BY STATION (Station-level Financial Comparison Table) */}
      <DealerStationRevenueTable
        rankings={data.stationRankings}
        selectedStationId={selectedStationId}
        onSelectStation={(id) => setSelectedStationId(id === selectedStationId ? "ALL" : id)}
        className="border-border bg-card shadow-xs"
      />

      {/* 6. REVENUE BREAKDOWN BY FUEL TYPE & PAYMENT COLLECTION SUMMARY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Fuel Type */}
        <DealerFuelRevenueBreakdown
          fuelRevenue={data.fuelRevenueBreakdown}
          className="border-border bg-card shadow-xs"
        />

        {/* Payment & Collection Summary */}
        <DealerPaymentCollectionSummary
          paymentBreakdown={data.paymentBreakdown}
          reconciliationRate={data.metrics.reconciliationRate.rawNumericValue || 99.8}
          className="border-border bg-card shadow-xs"
        />
      </div>

      {/* 7. BUSINESS INSIGHTS & REVENUE ALERTS */}
      <DealerRevenueAlerts
        alerts={data.revenueAlerts}
        className="border-border bg-card shadow-xs"
      />
    </div>
  );
}
