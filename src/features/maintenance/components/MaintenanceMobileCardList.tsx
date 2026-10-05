import { MaintenanceRecord } from "@/types/maintenance";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { MaintenanceStatusBadge } from "./MaintenanceStatusBadge";
import { MaintenancePriorityBadge } from "./MaintenancePriorityBadge";
import { Button } from "@/components/ui/button";
import { Eye, UserPlus, Play, CheckCircle, ShieldCheck, CheckSquare, CornerUpLeft } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface MaintenanceMobileCardListProps {
  records: MaintenanceRecord[];
  stations: FuelStation[];
  users: ManagedUser[];
  onView: (doc: MaintenanceRecord) => void;
  onAssign: (doc: MaintenanceRecord) => void;
  onStart: (doc: MaintenanceRecord) => void;
  onComplete: (doc: MaintenanceRecord) => void;
  onVerify: (doc: MaintenanceRecord) => void;
  onReturn: (doc: MaintenanceRecord) => void;
  onClose: (doc: MaintenanceRecord) => void;
  isDealer: boolean;
}

export function MaintenanceMobileCardList({
  records,
  stations,
  users,
  onView,
  onAssign,
  onStart,
  onComplete,
  onVerify,
  onReturn,
  onClose,
  isDealer,
}: MaintenanceMobileCardListProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(new Date(iso));
  };

  if (records.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground bg-card rounded-lg border border-border">
        No maintenance records found matching the filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {records.map((d) => (
        <div key={d.id} className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="p-4" onClick={() => onView(d)}>
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-semibold text-lg line-clamp-1 flex-1 pr-2">{d.title}</h3>
              <MaintenanceStatusBadge status={d.status} className="shrink-0" />
            </div>
            
            <div className="mt-3 text-sm flex flex-col gap-1 text-muted-foreground">
              <p><span className="font-medium text-foreground">Station:</span> {stationMap.get(d.stationId) || d.stationId}</p>
              <p><span className="font-medium text-foreground">Asset:</span> {d.assetType} {d.assetName ? `• ${d.assetName}` : ""}</p>
              <div className="grid grid-cols-2 gap-2 mt-2 items-center">
                <div>
                  <p className="text-xs">Reported</p>
                  <p className="font-medium text-foreground">{formatDate(d.reportedAt)}</p>
                </div>
                <div className="text-right">
                  <MaintenancePriorityBadge priority={d.priority} />
                </div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          <div className="p-2 bg-muted/20 flex flex-wrap gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => onView(d)}>
              <Eye className="h-4 w-4 mr-2" /> View
            </Button>
            
            {d.status === "REPORTED" && (
              <Button variant="outline" size="sm" onClick={() => onAssign(d)} className="text-amber-600 border-amber-200">
                <UserPlus className="h-4 w-4 mr-2" /> Assign
              </Button>
            )}

            {d.status === "ASSIGNED" && (
              <Button variant="default" size="sm" onClick={() => onStart(d)} className="bg-blue-600 hover:bg-blue-700">
                <Play className="h-4 w-4 mr-2" /> Start
              </Button>
            )}

            {d.status === "IN_PROGRESS" && (
              <Button variant="default" size="sm" onClick={() => onComplete(d)} className="bg-indigo-600 hover:bg-indigo-700">
                <CheckCircle className="h-4 w-4 mr-2" /> Complete
              </Button>
            )}

            {d.status === "COMPLETED" && (
              <>
                <Button variant="outline" size="sm" onClick={() => onReturn(d)} className="text-rose-600 border-rose-200">
                  <CornerUpLeft className="h-4 w-4 mr-1" /> Return
                </Button>
                <Button variant="default" size="sm" onClick={() => onVerify(d)} className="bg-emerald-600 hover:bg-emerald-700">
                  <ShieldCheck className="h-4 w-4 mr-2" /> Verify
                </Button>
              </>
            )}

            {d.status === "VERIFIED" && isDealer && (
              <Button variant="outline" size="sm" onClick={() => onClose(d)}>
                <CheckSquare className="h-4 w-4 mr-2" /> Close
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
