export interface UserSettings {
  userId: string;
  displayName: string;
  email: string;
  phone?: string;
  role: string;
  timezone: string;
  language: string;
  notificationPreferences: {
    shiftVerification: boolean;
    varianceAlerts: boolean;
    lowStock: boolean;
    deliveryDiscrepancies: boolean;
    creditOverdue: boolean;
    complianceExpiry: boolean;
    maintenanceAlerts: boolean;
    reconciliationPending: boolean;
  };
}

export interface OrganizationSettings {
  dealerId: string;
  organizationName: string;
  contactEmail?: string;
  contactPhone?: string;
  timezone: string;
  defaultDateFormat: string;
  defaultCurrency: string;
}

export interface StationSettings {
  stationId: string;
  stationName: string;
  stationCode: string;
  operatingStatus: "Active" | "Inactive" | "Maintenance";
  timezone: string;
  contactEmail?: string;
  contactPhone?: string;
}

// Editable payload for forms
export type EditableUserSettings = Omit<UserSettings, "userId" | "role" | "email">;
export type EditableOrganizationSettings = Omit<OrganizationSettings, "dealerId">;
export type EditableStationSettings = Pick<StationSettings, "operatingStatus" | "contactEmail" | "contactPhone" | "timezone">;
