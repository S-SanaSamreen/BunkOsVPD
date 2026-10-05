"use client";

import * as React from "react";
import { Receipt, CheckCircle2, ShoppingBag, CreditCard } from "lucide-react";
import { MetricCard } from "@/components/common/MetricCard";
import { DealerSalesMetrics } from "@/types/dashboard";

interface DealerSalesPerformanceCardsProps {
  metrics?: DealerSalesMetrics;
  className?: string;
}

export function DealerSalesPerformanceCards({
  metrics,
  className,
}: DealerSalesPerformanceCardsProps) {
  if (!metrics) return null;

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Sales Performance
        </h2>
        <span className="text-xs text-muted-foreground font-mono">Billed & Metered Sales</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Gross Sales */}
        <MetricCard
          title={metrics.grossSales.title}
          value={metrics.grossSales.value}
          secondaryValue={metrics.grossSales.secondaryValue}
          change={metrics.grossSales.trend}
          icon={<Receipt className="h-4 w-4 text-primary" />}
        />

        {/* 2. Net Collections */}
        <MetricCard
          title={metrics.netCollections.title}
          value={metrics.netCollections.value}
          secondaryValue={metrics.netCollections.secondaryValue}
          change={metrics.netCollections.trend}
          badge={metrics.netCollections.badge}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        />

        {/* 3. Total Transactions */}
        <MetricCard
          title={metrics.transactionCount.title}
          value={metrics.transactionCount.value}
          secondaryValue={metrics.transactionCount.secondaryValue}
          change={metrics.transactionCount.trend}
          icon={<ShoppingBag className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
        />

        {/* 4. Average Ticket Size */}
        <MetricCard
          title={metrics.averageSale.title}
          value={metrics.averageSale.value}
          secondaryValue={metrics.averageSale.secondaryValue}
          change={metrics.averageSale.trend}
          icon={<CreditCard className="h-4 w-4 text-primary" />}
        />
      </div>
    </div>
  );
}
