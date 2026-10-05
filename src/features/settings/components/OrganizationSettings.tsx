import * as React from "react";
import { OrganizationSettings, EditableOrganizationSettings } from "@/types/settings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";

interface OrganizationSettingsProps {
  settings: OrganizationSettings;
  onSave: (data: EditableOrganizationSettings) => Promise<void>;
  saving: boolean;
}

export function OrganizationSettingsSection({ settings, onSave, saving }: OrganizationSettingsProps) {
  const [formData, setFormData] = React.useState<EditableOrganizationSettings>({
    organizationName: settings.organizationName,
    contactEmail: settings.contactEmail || "",
    contactPhone: settings.contactPhone || "",
    timezone: settings.timezone,
    defaultDateFormat: settings.defaultDateFormat,
    defaultCurrency: settings.defaultCurrency,
  });

  const [isDirty, setIsDirty] = React.useState(false);

  const handleChange = (field: keyof EditableOrganizationSettings, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    await onSave(formData);
    setIsDirty(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>Primary configuration for your dealership.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Organization Name</Label>
              <Input 
                value={formData.organizationName} 
                onChange={(e) => handleChange("organizationName", e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label>Dealer ID (Read Only)</Label>
              <Input value={settings.dealerId} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Contact Email</Label>
              <Input 
                value={formData.contactEmail} 
                onChange={(e) => handleChange("contactEmail", e.target.value)} 
              />
            </div>
            <div className="space-y-2">
              <Label>Contact Phone</Label>
              <Input 
                value={formData.contactPhone} 
                onChange={(e) => handleChange("contactPhone", e.target.value)} 
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Regional Preferences</CardTitle>
          <CardDescription>Set defaults for date formats, currency, and timezone.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Timezone</Label>
              <Select value={formData.timezone} onValueChange={(val) => handleChange("timezone", val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Timezone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Asia/Kolkata">IST (Asia/Kolkata)</SelectItem>
                  <SelectItem value="UTC">UTC</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date Format</Label>
              <Select value={formData.defaultDateFormat} onValueChange={(val) => handleChange("defaultDateFormat", val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Date Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DD-MM-YYYY">DD-MM-YYYY</SelectItem>
                  <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                  <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Default Currency</Label>
              <Select value={formData.defaultCurrency} onValueChange={(val) => handleChange("defaultCurrency", val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INR">INR (₹)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 sticky bottom-4 z-10 bg-background/80 backdrop-blur-sm p-4 rounded-lg border shadow-sm">
        <Button 
          variant="outline" 
          disabled={!isDirty || saving}
          onClick={() => {
            setFormData({
              organizationName: settings.organizationName,
              contactEmail: settings.contactEmail || "",
              contactPhone: settings.contactPhone || "",
              timezone: settings.timezone,
              defaultDateFormat: settings.defaultDateFormat,
              defaultCurrency: settings.defaultCurrency,
            });
            setIsDirty(false);
          }}
        >
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={!isDirty || saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </div>
    </div>
  );
}
