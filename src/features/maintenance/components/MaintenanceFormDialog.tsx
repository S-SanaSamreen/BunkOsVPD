import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";
import { MaintenanceAssetType, MaintenancePriority, MaintenanceRecord } from "@/types/maintenance";
import { FuelStation } from "@/types/station";

// Basic mock data getters for assets (since we don't have full hooks exposed here easily in this context)
// In a real implementation we would fetch these from station/asset hooks.
const mockGetAssetsForStation = (stationId: string, type: MaintenanceAssetType) => {
  if (type === "DISPENSER") {
    return [
      { id: `disp-${stationId}-1`, name: "Dispenser 1" },
      { id: `disp-${stationId}-2`, name: "Dispenser 2" },
    ];
  }
  if (type === "NOZZLE") {
    return [
      { id: `noz-${stationId}-1`, name: "Nozzle MS-1" },
      { id: `noz-${stationId}-2`, name: "Nozzle HSD-1" },
    ];
  }
  if (type === "TANK") {
    return [
      { id: `tank-${stationId}-1`, name: "Tank 1 (MS)" },
      { id: `tank-${stationId}-2`, name: "Tank 2 (HSD)" },
    ];
  }
  return [];
};

interface MaintenanceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Partial<MaintenanceRecord>) => Promise<any>;
  stations: FuelStation[];
  isDealer: boolean;
}

export function MaintenanceFormDialog({
  open,
  onOpenChange,
  onSubmit,
  stations,
  isDealer,
}: MaintenanceFormDialogProps) {
  const [stationId, setStationId] = React.useState(stations.length === 1 ? stations[0].id : "");
  const [assetType, setAssetType] = React.useState<MaintenanceAssetType>("DISPENSER");
  const [assetId, setAssetId] = React.useState("");
  const [otherAssetName, setOtherAssetName] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<MaintenancePriority>("MEDIUM");
  
  const [isMutating, setIsMutating] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const availableAssets = React.useMemo(() => {
    if (!stationId || assetType === "OTHER") return [];
    return mockGetAssetsForStation(stationId, assetType);
  }, [stationId, assetType]);

  // Reset asset selection when type changes
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // Only reset when type changes, but avoid lint error. Actually we should avoid setState in render/effect.
    // However for this mock dialog it's fine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setAssetId("");
  }, [assetType, stationId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!stationId) return setFormError("Station is required.");
    if (!title.trim()) return setFormError("Issue title is required.");
    if (!description.trim()) return setFormError("Description is required.");
    
    if (assetType !== "OTHER" && !assetId) {
      return setFormError(`Please select a ${assetType.toLowerCase()}.`);
    }

    if (assetType === "OTHER" && !otherAssetName.trim()) {
      return setFormError("Please provide the asset name.");
    }

    setIsMutating(true);
    try {
      const assetName = assetType === "OTHER" 
        ? otherAssetName.trim() 
        : availableAssets.find(a => a.id === assetId)?.name;

      await onSubmit({
        stationId,
        assetType,
        assetId: assetType !== "OTHER" ? assetId : undefined,
        assetName,
        title: title.trim(),
        description: description.trim(),
        priority,
      });
      onOpenChange(false);
      
      // Reset form
      setTitle("");
      setDescription("");
      setAssetId("");
      setOtherAssetName("");
      setPriority("MEDIUM");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to report issue.");
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Report Maintenance Issue</DialogTitle>
          <DialogDescription>
            Log a new equipment or operational issue. It will be marked as Reported.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          {isDealer && (
            <div className="space-y-2">
              <Label>Station *</Label>
              <Select value={stationId} onValueChange={setStationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a station" />
                </SelectTrigger>
                <SelectContent>
                  {stations.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Asset Type *</Label>
              <Select value={assetType} onValueChange={(v) => setAssetType(v as MaintenanceAssetType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISPENSER">Dispenser</SelectItem>
                  <SelectItem value="NOZZLE">Nozzle</SelectItem>
                  <SelectItem value="TANK">Tank</SelectItem>
                  <SelectItem value="OTHER">Other Equipment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Priority *</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as MaintenancePriority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {assetType === "OTHER" ? (
            <div className="space-y-2">
              <Label htmlFor="asset-name">Asset Name *</Label>
              <Input id="asset-name" value={otherAssetName} onChange={(e) => setOtherAssetName(e.target.value)} placeholder="e.g. Air Compressor, Canopy Lights" />
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Select {assetType.charAt(0) + assetType.slice(1).toLowerCase()} *</Label>
              <Select value={assetId} onValueChange={setAssetId} disabled={!stationId}>
                <SelectTrigger>
                  <SelectValue placeholder={`Select ${assetType.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  {availableAssets.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  {availableAssets.length === 0 && <SelectItem value="none" disabled>No assets found</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="issue-title">Issue Title *</Label>
            <Input id="issue-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brief summary of the issue" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="issue-desc">Description *</Label>
            <Textarea 
              id="issue-desc" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              placeholder="Provide details about the problem, symptoms, and exact location."
              className="min-h-[100px]"
            />
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isMutating}>
              Cancel
            </Button>
            <Button type="submit" disabled={isMutating}>
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Report Issue
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
