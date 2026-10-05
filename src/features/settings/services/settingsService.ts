import { UserSettings, OrganizationSettings, StationSettings, EditableUserSettings, EditableOrganizationSettings, EditableStationSettings } from "@/types/settings";

export interface ISettingsService {
  getUserSettings(userId: string): Promise<UserSettings>;
  updateUserSettings(userId: string, data: EditableUserSettings): Promise<UserSettings>;
  
  getOrganizationSettings(dealerId: string): Promise<OrganizationSettings>;
  updateOrganizationSettings(dealerId: string, data: EditableOrganizationSettings): Promise<OrganizationSettings>;
  
  getStationSettings(stationId: string): Promise<StationSettings>;
  updateStationSettings(stationId: string, data: EditableStationSettings): Promise<StationSettings>;
}

// In-memory mock data
let mockUser: UserSettings = {
  userId: "usr-01",
  displayName: "Vikramaditya Rao",
  email: "dealer@highwayfuels.com",
  phone: "+91 9876543210",
  role: "DEALER_OWNER",
  timezone: "Asia/Kolkata",
  language: "English",
  notificationPreferences: {
    shiftVerification: true,
    varianceAlerts: true,
    lowStock: true,
    deliveryDiscrepancies: true,
    creditOverdue: false,
    complianceExpiry: true,
    maintenanceAlerts: true,
    reconciliationPending: true,
  }
};

let mockOrg: OrganizationSettings = {
  dealerId: "org-01",
  organizationName: "Highway Super Fuels Group",
  contactEmail: "admin@highwayfuels.com",
  contactPhone: "+91 8888888888",
  timezone: "Asia/Kolkata",
  defaultDateFormat: "DD-MM-YYYY",
  defaultCurrency: "INR",
};

let mockStation: StationSettings = {
  stationId: "stn-01",
  stationName: "Highway Super Fuels",
  stationCode: "STN-HYD-04",
  operatingStatus: "Active",
  timezone: "Asia/Kolkata",
  contactEmail: "stn01@highwayfuels.com",
  contactPhone: "+91 7777777777",
};

class MockSettingsServiceImpl implements ISettingsService {
  async getUserSettings(userId: string): Promise<UserSettings> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return { ...mockUser, userId }; // In a real app we fetch specific user
  }

  async updateUserSettings(userId: string, data: EditableUserSettings): Promise<UserSettings> {
    await new Promise(resolve => setTimeout(resolve, 600));
    mockUser = { ...mockUser, ...data, userId };
    return { ...mockUser };
  }

  async getOrganizationSettings(dealerId: string): Promise<OrganizationSettings> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return { ...mockOrg, dealerId };
  }

  async updateOrganizationSettings(dealerId: string, data: EditableOrganizationSettings): Promise<OrganizationSettings> {
    await new Promise(resolve => setTimeout(resolve, 600));
    mockOrg = { ...mockOrg, ...data, dealerId };
    return { ...mockOrg };
  }

  async getStationSettings(stationId: string): Promise<StationSettings> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return { ...mockStation, stationId };
  }

  async updateStationSettings(stationId: string, data: EditableStationSettings): Promise<StationSettings> {
    await new Promise(resolve => setTimeout(resolve, 600));
    mockStation = { ...mockStation, ...data, stationId };
    return { ...mockStation };
  }
}

export const MockSettingsService = new MockSettingsServiceImpl();
