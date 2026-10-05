import { useState, useCallback, useEffect } from "react";
import { MockSettingsService } from "../services/settingsService";
import { useAuth } from "@/lib/auth/AuthContext";
import { UserSettings, OrganizationSettings, StationSettings, EditableUserSettings, EditableOrganizationSettings, EditableStationSettings } from "@/types/settings";

export function useSettings(targetStationId?: string) {
  const { user, role } = useAuth();
  
  const [userSettings, setUserSettings] = useState<UserSettings | null>(null);
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings | null>(null);
  const [stationSettings, setStationSettings] = useState<StationSettings | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isDealer = role === "DEALER_OWNER" || role === "SUPER_ADMIN";
  const isManager = role === "STATION_MANAGER";
  
  const loadSettings = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const uSettings = await MockSettingsService.getUserSettings(user.id);
      setUserSettings(uSettings);

      if (isDealer) {
        const org = await MockSettingsService.getOrganizationSettings("org-01"); // mock dealer ID
        setOrgSettings(org);
      }

      if (targetStationId || user.stationId) {
        const sId = targetStationId || user.stationId;
        if (sId) {
          const stn = await MockSettingsService.getStationSettings(sId);
          setStationSettings(stn);
        }
      }

    } catch (err) {
      setError("Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, [user, role, isDealer, targetStationId]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveUserSettings = async (data: EditableUserSettings) => {
    if (!user) return;
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      const res = await MockSettingsService.updateUserSettings(user.id, data);
      setUserSettings(res);
      setSuccess("Profile settings saved successfully.");
    } catch (err) {
      setError("Failed to save user settings.");
    } finally {
      setSaving(false);
    }
  };

  const saveOrgSettings = async (data: EditableOrganizationSettings) => {
    if (!isDealer) return;
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      const res = await MockSettingsService.updateOrganizationSettings("org-01", data);
      setOrgSettings(res);
      setSuccess("Organization settings saved successfully.");
    } catch (err) {
      setError("Failed to save organization settings.");
    } finally {
      setSaving(false);
    }
  };

  const saveStationSettings = async (stationId: string, data: EditableStationSettings) => {
    if (!isDealer && !isManager) return;
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      const res = await MockSettingsService.updateStationSettings(stationId, data);
      setStationSettings(res);
      setSuccess("Station settings saved successfully.");
    } catch (err) {
      setError("Failed to save station settings.");
    } finally {
      setSaving(false);
    }
  };

  const clearSuccess = () => setSuccess(null);
  const clearError = () => setError(null);

  return {
    userSettings,
    orgSettings,
    stationSettings,
    loading,
    saving,
    error,
    success,
    saveUserSettings,
    saveOrgSettings,
    saveStationSettings,
    refresh: loadSettings,
    clearSuccess,
    clearError,
    isDealer,
    isManager
  };
}
