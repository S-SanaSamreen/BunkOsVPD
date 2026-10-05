import { DashboardChartPoint } from "./dashboard";

export interface AnalyticsFilter {
  stationId?: string;
  dateRange: "TODAY" | "YESTERDAY" | "LAST_7_DAYS" | "LAST_30_DAYS" | "THIS_MONTH" | "CUSTOM";
  dateFrom?: string;
  dateTo?: string;
}

export interface AnalyticsTrendSeries {
  title: string;
  description?: string;
  data: DashboardChartPoint[];
  type?: "area" | "bar";
  valuePrefix?: string;
  valueSuffix?: string;
}

export interface AnalyticsDistributionData {
  category: string;
  value: number;
  color?: string;
}

export interface AnalyticsDashboardData {
  salesTrend: AnalyticsTrendSeries;
  dispensingTrend: AnalyticsTrendSeries;
  inventoryLevels: AnalyticsDistributionData[];
  shiftStatusDistribution: AnalyticsDistributionData[];
  reconciliationStatusDistribution: AnalyticsDistributionData[];
  paymentDistribution: AnalyticsDistributionData[];
  creditAging?: AnalyticsDistributionData[];
  maintenanceStatusDistribution: AnalyticsDistributionData[];
  metrics: {
    totalSales: number;
    totalDispensed: number;
    openReconciliations: number;
    activeShifts: number;
  };
}
