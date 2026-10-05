import * as React from "react";
import { ReconciliationRecord } from "@/types/audit";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, FileWarning, Search, CheckCircle, XCircle } from "lucide-react";
import { MaintenancePriorityBadge as SeverityBadge } from "@/features/maintenance/components/MaintenancePriorityBadge";
import { Separator } from "@/components/ui/separator";

interface ReconciliationMobileCardListProps {
  records: ReconciliationRecord[];
  stations: FuelStation[];
  users: ManagedUser[];
  onView: (doc: ReconciliationRecord) => void;
  onReview: (doc: ReconciliationRecord) => void;
  onResolve: (doc: ReconciliationRecord) => void;
  onDismiss: (doc: ReconciliationRecord) => void;
}

export function ReconciliationMobileCardList({
  records,
  stations,
  users,
  onView,
  onReview,
  onResolve,
  onDismiss,
}: ReconciliationMobileCardListProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  };

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case "OPEN":
        return <Badge variant="destructive">Open</Badge>;
      case "UNDER_REVIEW":
        return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">Reviewing</Badge>;
      case "RESOLVED":
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Resolved</Badge>;
      case "DISMISSED":
        return <Badge variant="secondary">Dismissed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (records.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground bg-card rounded-lg border border-border">
        No reconciliation records found matching the filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {records.map((d) => (
        <div key={d.id} className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="p-4" onClick={() => onView(d)}>
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-semibold text-[15px] line-clamp-1 flex-1 pr-2">
                {d.reconciliationType.replace(/_/g, " ")}
              </h3>
              <StatusBadge status={d.status} />
            </div>
            
            <div className="mt-3 text-sm flex flex-col gap-1 text-muted-foreground">
              <p><span className="font-medium text-foreground">Station:</span> {stationMap.get(d.stationId) || d.stationId}</p>
              <p><span className="font-medium text-foreground">Reference:</span> {d.referenceType} ({d.referenceId})</p>
              
              <div className="flex items-center gap-2 mt-1">
                <span className="font-medium text-foreground">Variance:</span>
                <span className={`font-mono ${d.variance && d.variance < 0 ? 'text-rose-600' : d.variance && d.variance > 0 ? 'text-blue-600' : 'text-slate-500'}`}>
                  {d.variance !== undefined ? `${d.variance > 0 ? '+' : ''}${d.variance} ${d.unit || ''}` : "N/A"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-2 items-center">
                <div>
                  <p className="text-xs">Identified</p>
                  <p className="font-medium text-foreground">{formatDate(d.identifiedAt)}</p>
                </div>
                <div className="text-right">
                  <SeverityBadge priority={d.severity as any} />
                </div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          <div className="p-2 bg-muted/20 flex flex-wrap gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => onView(d)}>
              <Eye className="h-4 w-4 mr-2" /> View
            </Button>
            
            {d.status === "OPEN" && (
              <>
                <Button variant="outline" size="sm" onClick={() => onDismiss(d)} className="text-slate-600">
                  <XCircle className="h-4 w-4 mr-2" /> Dismiss
                </Button>
                <Button variant="outline" size="sm" onClick={() => onReview(d)} className="text-amber-600 border-amber-200">
                  <Search className="h-4 w-4 mr-2" /> Review
                </Button>
              </>
            )}

            {d.status === "UNDER_REVIEW" && (
              <>
                <Button variant="outline" size="sm" onClick={() => onDismiss(d)} className="text-slate-600">
                  <XCircle className="h-4 w-4 mr-2" /> Dismiss
                </Button>
                <Button variant="default" size="sm" onClick={() => onResolve(d)} className="bg-emerald-600 hover:bg-emerald-700">
                  <CheckCircle className="h-4 w-4 mr-2" /> Resolve
                </Button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
