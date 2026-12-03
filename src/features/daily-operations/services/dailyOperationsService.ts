import {
  DailyOperationsSummary,
  OperationalTask,
  OperationalActivity,
} from "@/types/daily-operations";
import { apiFetch } from "@/lib/api/client";

export interface IDailyOperationsService {
  getDailyOperationsSummary(stationId: string, date: string): Promise<DailyOperationsSummary>;
  getOperationalTasks(stationId: string, date: string): Promise<OperationalTask[]>;
  getOperationalActivity(stationId: string, date: string): Promise<OperationalActivity[]>;
}

class ApiDailyOperationsService implements IDailyOperationsService {
  async getDailyOperationsSummary(
    stationId: string,
    date: string
  ): Promise<DailyOperationsSummary> {
    const params = new URLSearchParams({ stationId, date });
    return apiFetch<DailyOperationsSummary>(
      `/insights/daily-operations/summary?${params.toString()}`
    );
  }

  async getOperationalTasks(stationId: string, date: string): Promise<OperationalTask[]> {
    const params = new URLSearchParams({ stationId, date });
    return apiFetch<OperationalTask[]>(
      `/insights/daily-operations/tasks?${params.toString()}`
    );
  }

  async getOperationalActivity(stationId: string, date: string): Promise<OperationalActivity[]> {
    const params = new URLSearchParams({ stationId, date });
    return apiFetch<OperationalActivity[]>(
      `/insights/daily-operations/activity?${params.toString()}`
    );
  }
}

export const MockDailyOperationsService = new ApiDailyOperationsService();
