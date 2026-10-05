import { AnalyticsFilter, AnalyticsDashboardData } from "@/types/analytics";

export interface IAnalyticsService {
  getDashboardData(filter: AnalyticsFilter): Promise<AnalyticsDashboardData>;
}

class MockAnalyticsServiceImpl implements IAnalyticsService {
  async getDashboardData(filter: AnalyticsFilter): Promise<AnalyticsDashboardData> {
    await new Promise(resolve => setTimeout(resolve, 700));

    const isFiltered = filter.stationId && filter.stationId !== "ALL";
    const multiplier = isFiltered ? 0.3 : 1;

    // Generate random trend data
    const generateTrend = (base: number) => {
      return Array.from({ length: 7 }).map((_, i) => ({
        label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
        value: Math.floor((base + Math.random() * base * 0.5) * multiplier),
      }));
    };

    return {
      salesTrend: {
        title: "Sales Trend (7 Days)",
        data: generateTrend(50000),
        valuePrefix: "₹",
        type: "area"
      },
      dispensingTrend: {
        title: "Fuel Dispensed (7 Days)",
        data: generateTrend(5000),
        valueSuffix: " L",
        type: "bar"
      },
      inventoryLevels: [
        { category: "Tank 1 (MS)", value: 5500 * multiplier, color: "#3b82f6" },
        { category: "Tank 2 (HSD)", value: 8500 * multiplier, color: "#f59e0b" },
      ],
      shiftStatusDistribution: [
        { category: "Completed", value: 14 * multiplier, color: "#10b981" },
        { category: "Open", value: 2 * multiplier, color: "#3b82f6" },
        { category: "Under Review", value: 1 * multiplier, color: "#f59e0b" },
      ],
      reconciliationStatusDistribution: [
        { category: "Resolved", value: 20 * multiplier, color: "#10b981" },
        { category: "Open", value: 3 * multiplier, color: "#ef4444" },
        { category: "Under Review", value: 2 * multiplier, color: "#f59e0b" },
      ],
      paymentDistribution: [
        { category: "UPI", value: 45 * multiplier, color: "#8b5cf6" },
        { category: "Card", value: 30 * multiplier, color: "#ec4899" },
        { category: "Cash", value: 25 * multiplier, color: "#10b981" },
      ],
      maintenanceStatusDistribution: [
        { category: "Completed", value: 10 * multiplier, color: "#10b981" },
        { category: "In Progress", value: 2 * multiplier, color: "#f59e0b" },
        { category: "Reported", value: 1 * multiplier, color: "#ef4444" },
      ],
      metrics: {
        totalSales: 450000 * multiplier,
        totalDispensed: 45000 * multiplier,
        openReconciliations: Math.floor(3 * multiplier),
        activeShifts: Math.floor(2 * multiplier) || 1,
      }
    };
  }
}

export const MockAnalyticsService = new MockAnalyticsServiceImpl();
