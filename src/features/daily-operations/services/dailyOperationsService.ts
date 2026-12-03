import {
  DailyOperationsSummary,
  OperationalTask,
  OperationalActivity,
} from "@/types/daily-operations";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IDailyOperationsService {
  getDailyOperationsSummary(
    stationId: string,
    date: string
  ): Promise<DailyOperationsSummary>;
  getOperationalTasks(stationId: string, date: string): Promise<OperationalTask[]>;
  getOperationalActivity(
    stationId: string,
    date: string
  ): Promise<OperationalActivity[]>;
}

interface DailyOperationsBundle {
  summary: DailyOperationsSummary;
  tasks: OperationalTask[];
  activities: OperationalActivity[];
}

class FastAPIDailyOperationsService implements IDailyOperationsService {
  private fetchBundle(stationId: string, date: string): Promise<DailyOperationsBundle> {
    return apiClient.get<DailyOperationsBundle>(
      `/manager/daily-operations${buildQueryString({ stationId, date })}`
    );
  }

  async getDailyOperationsSummary(
    stationId: string,
    date: string
  ): Promise<DailyOperationsSummary> {
    const data = await this.fetchBundle(stationId, date);
    return data.summary;
  }

  async getOperationalTasks(
    stationId: string,
    date: string
  ): Promise<OperationalTask[]> {
    const data = await this.fetchBundle(stationId, date);
    return data.tasks;
  }

  async getOperationalActivity(
    stationId: string,
    date: string
  ): Promise<OperationalActivity[]> {
    const data = await this.fetchBundle(stationId, date);
    return data.activities;
  }
}

export const MockDailyOperationsService: IDailyOperationsService =
  new FastAPIDailyOperationsService();
