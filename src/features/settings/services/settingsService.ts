import {
  UserSettings,
  OrganizationSettings,
  StationSettings,
  EditableUserSettings,
  EditableOrganizationSettings,
  EditableStationSettings,
} from "@/types/settings";
import { apiFetch } from "@/lib/api/client";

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

class ApiSettingsService implements ISettingsService {
  async getUserSettings(userId: string): Promise<UserSettings> {
    return apiFetch<UserSettings>(`/settings/user/${encodeURIComponent(userId)}`);
  }

  async updateUserSettings(userId: string, data: EditableUserSettings): Promise<UserSettings> {
    return apiFetch<UserSettings>(`/settings/user/${encodeURIComponent(userId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async getOrganizationSettings(dealerId: string): Promise<OrganizationSettings> {
    return apiFetch<OrganizationSettings>(`/settings/organization/${encodeURIComponent(dealerId)}`);
  }

  async updateOrganizationSettings(
    dealerId: string,
    data: EditableOrganizationSettings
  ): Promise<OrganizationSettings> {
    return apiFetch<OrganizationSettings>(
      `/settings/organization/${encodeURIComponent(dealerId)}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      }
    );
  }

  async getStationSettings(stationId: string): Promise<StationSettings> {
    return apiFetch<StationSettings>(`/settings/station/${encodeURIComponent(stationId)}`);
  }

  async updateStationSettings(
    stationId: string,
    data: EditableStationSettings
  ): Promise<StationSettings> {
    return apiFetch<StationSettings>(`/settings/station/${encodeURIComponent(stationId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }
}

export const MockSettingsService = new ApiSettingsService();
