import * as React from "react";
import { ReportSummaryMetric } from "@/types/reports";
import { MetricCard } from "@/components/common/MetricCard";
import { BarChart3 } from "lucide-react";

interface ReportSummaryCardsProps {
  metrics: ReportSummaryMetric[];
}

export function ReportSummaryCards({ metrics }: ReportSummaryCardsProps) {
  if (!metrics || metrics.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((m) => (
        <MetricCard
          key={m.id}
          title={m.label}
          value={m.isCurrency && typeof m.value === 'number' 
            ? `₹${m.value.toLocaleString('en-IN')}` 
            : typeof m.value === 'number' 
              ? m.value.toLocaleString('en-IN') 
              : m.value
          }
          icon={<BarChart3 className="h-4 w-4 text-muted-foreground" />}
        />
      ))}
    </div>
  );
}
