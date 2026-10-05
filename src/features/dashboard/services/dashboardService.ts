import {
  DealerDashboardData,
  ManagerDashboardData,
  AttendantDashboardData,
  ControlDashboardData,
} from "@/types/dashboard";
import { mockDealerDashboardData } from "@/mocks/dashboard/dealerMockData";
import { mockManagerDashboardData } from "@/mocks/dashboard/managerMockData";
import { mockAttendantDashboardData } from "@/mocks/dashboard/attendantMockData";
import { mockControlDashboardData } from "@/mocks/dashboard/controlMockData";

/**
 * Dashboard Service Interface
 * Defines clean boundary for fetching dashboard telemetry.
 * Readies the frontend for FastAPI integration without UI refactoring.
 */
export interface IDashboardService {
  getDealerDashboard(stationId?: string): Promise<DealerDashboardData>;
  getManagerDashboard(stationId?: string): Promise<ManagerDashboardData>;
  getAttendantDashboard(operatorId?: string): Promise<AttendantDashboardData>;
  getControlDashboard(): Promise<ControlDashboardData>;
}

export class MockDashboardService implements IDashboardService {
  private simulateDelay(ms: number = 250): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getDealerDashboard(stationId?: string): Promise<DealerDashboardData> {
    await this.simulateDelay(200);

    const baseData = { ...mockDealerDashboardData };
    const isFiltered = Boolean(stationId && stationId !== "ALL");

    if (isFiltered) {
      const targetStation = baseData.stationPerformances.find((s) => s.id === stationId);
      if (targetStation) {
        const ratio = targetStation.todayRevenue / (baseData.metrics.totalSales.rawNumericValue || 1495000);
        
        return {
          ...baseData,
          stationId,
          metrics: {
            ...baseData.metrics,
            totalSales: {
              ...baseData.metrics.totalSales,
              value: `₹ ${targetStation.todayRevenue.toLocaleString("en-IN")}`,
              rawNumericValue: targetStation.todayRevenue,
              secondaryValue: `${targetStation.name}`,
            },
          },
          revenueMetrics: baseData.revenueMetrics ? {
            ...baseData.revenueMetrics,
            todayRevenue: {
              ...baseData.revenueMetrics.todayRevenue,
              value: `₹ ${targetStation.todayRevenue.toLocaleString("en-IN")}`,
              rawNumericValue: targetStation.todayRevenue,
              secondaryValue: targetStation.name,
            },
            totalRevenue: {
              ...baseData.revenueMetrics.totalRevenue,
              value: `₹ ${Math.round(14280000 * ratio).toLocaleString("en-IN")}`,
              secondaryValue: `Station Share: ${(ratio * 100).toFixed(1)}%`,
            },
          } : undefined,
          salesMetrics: baseData.salesMetrics ? {
            ...baseData.salesMetrics,
            grossSales: {
              ...baseData.salesMetrics.grossSales,
              value: `₹ ${targetStation.todayRevenue.toLocaleString("en-IN")}`,
              rawNumericValue: targetStation.todayRevenue,
              secondaryValue: `${targetStation.todayVolumeLitres.toLocaleString("en-IN")} L Dispensed`,
            },
            netCollections: {
              ...baseData.salesMetrics.netCollections,
              value: `₹ ${Math.round(targetStation.todayRevenue * 0.998).toLocaleString("en-IN")}`,
              rawNumericValue: Math.round(targetStation.todayRevenue * 0.998),
            },
            transactionCount: {
              ...baseData.salesMetrics.transactionCount,
              value: `${Math.round(1482 * ratio)}`,
              rawNumericValue: Math.round(1482 * ratio),
            },
          } : undefined,
          paymentBreakdown: baseData.paymentBreakdown?.map((pb) => ({
            ...pb,
            amount: Math.round(pb.amount * ratio),
            transactionCount: Math.round(pb.transactionCount * ratio),
          })),
          fuelRevenueBreakdown: baseData.fuelRevenueBreakdown?.map((fr) => ({
            ...fr,
            revenue: Math.round(fr.revenue * ratio),
            volume: Math.round(fr.volume * ratio),
          })),
          salesTrend: baseData.salesTrend.map((pt) => ({
            ...pt,
            value: Math.round(pt.value * ratio),
            secondaryValue: pt.secondaryValue ? Math.round(pt.secondaryValue * ratio) : undefined,
          })),
          revenueTrendByRange: baseData.revenueTrendByRange ? {
            today: baseData.revenueTrendByRange.today.map((pt) => ({
              ...pt,
              value: Math.round(pt.value * ratio),
            })),
            sevenDays: baseData.revenueTrendByRange.sevenDays.map((pt) => ({
              ...pt,
              value: Math.round(pt.value * ratio),
            })),
            thirtyDays: baseData.revenueTrendByRange.thirtyDays.map((pt) => ({
              ...pt,
              value: Math.round(pt.value * ratio),
            })),
          } : undefined,
          stationRankings: baseData.stationRankings?.filter((st) => st.id === stationId),
          stationPerformances: baseData.stationPerformances.filter((st) => st.id === stationId),
          revenueAlerts: baseData.revenueAlerts?.filter((a) => !a.stationName || a.stationName.includes(targetStation.name)),
          lastRefreshedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
      }
    }

    return {
      ...baseData,
      stationId,
      lastRefreshedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }

  async getManagerDashboard(stationId?: string): Promise<ManagerDashboardData> {
    await this.simulateDelay(200);
    return {
      ...mockManagerDashboardData,
      stationId: stationId || "stn-01",
      lastRefreshedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }

  async getAttendantDashboard(): Promise<AttendantDashboardData> {
    await this.simulateDelay(200);
    return {
      ...mockAttendantDashboardData,
      lastRefreshedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }

  async getControlDashboard(): Promise<ControlDashboardData> {
    await this.simulateDelay(200);
    return {
      ...mockControlDashboardData,
      lastRefreshedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
  }
}

export const dashboardService: IDashboardService = new MockDashboardService();
