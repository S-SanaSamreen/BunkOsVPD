"use client";

import * as React from "react";
import { TrendingUp, DollarSign, Calendar, Target } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { DealerRevenueMetrics } from "@/types/dashboard";

interface DealerRevenueSummaryCardsProps {
  metrics?: DealerRevenueMetrics;
  className?: string;
}

export function DealerRevenueSummaryCards({
  metrics,
  className,
}: DealerRevenueSummaryCardsProps) {
  if (!metrics) return null;

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Revenue Summary
        </h2>
        <span className="text-xs text-muted-foreground font-mono">Consolidated Financials</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Revenue (MTD) */}
        <MetricCard
          title={metrics.totalRevenue.title}
          value={metrics.totalRevenue.value}
          secondaryValue={metrics.totalRevenue.secondaryValue}
          change={metrics.totalRevenue.trend}
          badge={metrics.totalRevenue.badge}
          icon={<DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        />

        {/* 2. Today's Revenue */}
        <MetricCard
          title={metrics.todayRevenue.title}
          value={metrics.todayRevenue.value}
          secondaryValue={metrics.todayRevenue.secondaryValue}
          change={metrics.todayRevenue.trend}
          badge={metrics.todayRevenue.badge}
          icon={<TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        />

        {/* 3. Monthly Run Rate */}
        <MetricCard
          title={metrics.monthRevenue.title}
          value={metrics.monthRevenue.value}
          secondaryValue={metrics.monthRevenue.secondaryValue}
          change={metrics.monthRevenue.trend}
          badge={metrics.monthRevenue.badge}
          icon={<Calendar className="h-4 w-4 text-primary" />}
        />

        {/* 4. Revenue Growth */}
        <MetricCard
          title={metrics.revenueGrowth.title}
          value={metrics.revenueGrowth.value}
          secondaryValue={metrics.revenueGrowth.secondaryValue}
          change={metrics.revenueGrowth.trend}
          badge={metrics.revenueGrowth.badge}
          icon={<Target className="h-4 w-4 text-primary" />}
        />
      </div>
    </div>
  );
}
