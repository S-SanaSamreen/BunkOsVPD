import {
  DealerDashboardData,
  ManagerDashboardData,
  AttendantDashboardData,
  ControlDashboardData,
} from "@/types/dashboard";
import { apiFetch } from "@/lib/api/client";

/**
 * Dashboard Service Interface
 * Fetches live operational telemetry from FastAPI + Supabase.
 */
export interface IDashboardService {
  getDealerDashboard(stationId?: string): Promise<DealerDashboardData>;
  getManagerDashboard(stationId?: string): Promise<ManagerDashboardData>;
  getAttendantDashboard(operatorId?: string): Promise<AttendantDashboardData>;
  getControlDashboard(): Promise<ControlDashboardData>;
}

export class ApiDashboardService implements IDashboardService {
  async getDealerDashboard(stationId?: string): Promise<DealerDashboardData> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    return apiFetch<DealerDashboardData>(`/insights/dashboard/dealer${qs ? `?${qs}` : ""}`);
  }

  async getManagerDashboard(stationId?: string): Promise<ManagerDashboardData> {
    const params = new URLSearchParams();
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    const qs = params.toString();
    return apiFetch<ManagerDashboardData>(`/insights/dashboard/manager${qs ? `?${qs}` : ""}`);
  }

  async getAttendantDashboard(operatorId?: string): Promise<AttendantDashboardData> {
    const params = new URLSearchParams();
    if (operatorId) params.set("operatorId", operatorId);
    const qs = params.toString();
    return apiFetch<AttendantDashboardData>(`/insights/dashboard/attendant${qs ? `?${qs}` : ""}`);
  }

  async getControlDashboard(): Promise<ControlDashboardData> {
    return apiFetch<ControlDashboardData>("/insights/dashboard/control");
  }
}

export { ApiDashboardService as MockDashboardService };
export const dashboardService: IDashboardService = new ApiDashboardService();
