import {
  UserSettings,
  OrganizationSettings,
  StationSettings,
  EditableUserSettings,
  EditableOrganizationSettings,
  EditableStationSettings,
} from "@/types/settings";
import { apiClient } from "@/lib/api/client";

export interface ISettingsService {
  getUserSettings(userId: string): Promise<UserSettings>;
  updateUserSettings(userId: string, data: EditableUserSettings): Promise<UserSettings>;

  getOrganizationSettings(dealerId: string): Promise<OrganizationSettings>;
  updateOrganizationSettings(
    dealerId: string,
    data: EditableOrganizationSettings
  ): Promise<OrganizationSettings>;

  getStationSettings(stationId: string): Promise<StationSettings>;
  updateStationSettings(
    stationId: string,
    data: EditableStationSettings
  ): Promise<StationSettings>;
}

class FastAPISettingsService implements ISettingsService {
  async getUserSettings(_userId: string): Promise<UserSettings> {
    return apiClient.get<UserSettings>("/settings/user");
  }

  async updateUserSettings(
    _userId: string,
    data: EditableUserSettings
  ): Promise<UserSettings> {
    return apiClient.patch<UserSettings>("/settings/user", data);
  }

  async getOrganizationSettings(_dealerId: string): Promise<OrganizationSettings> {
    return apiClient.get<OrganizationSettings>("/settings/organization");
  }

  async updateOrganizationSettings(
    _dealerId: string,
    data: EditableOrganizationSettings
  ): Promise<OrganizationSettings> {
    return apiClient.patch<OrganizationSettings>("/settings/organization", data);
  }

  async getStationSettings(stationId: string): Promise<StationSettings> {
    return apiClient.get<StationSettings>(`/settings/station/${stationId}`);
  }

  async updateStationSettings(
    stationId: string,
    data: EditableStationSettings
  ): Promise<StationSettings> {
    return apiClient.patch<StationSettings>(`/settings/station/${stationId}`, data);
  }
}

export const MockSettingsService: ISettingsService = new FastAPISettingsService();
