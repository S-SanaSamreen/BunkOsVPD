import * as React from "react";
import { ComplianceDocument } from "@/types/compliance";
import { FuelStation } from "@/types/station";
import { ComplianceStatusBadge } from "./ComplianceStatusBadge";
import { Button } from "@/components/ui/button";
import { Eye, Edit, History } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface ComplianceDocumentMobileCardListProps {
  documents: ComplianceDocument[];
  stations: FuelStation[];
  onView: (doc: ComplianceDocument) => void;
  onEdit: (doc: ComplianceDocument) => void;
  onHistory: (doc: ComplianceDocument) => void;
}

export function ComplianceDocumentMobileCardList({
  documents,
  stations,
  onView,
  onEdit,
  onHistory,
}: ComplianceDocumentMobileCardListProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(new Date(iso));
  };

  if (documents.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground bg-card rounded-lg border border-border">
        No documents found matching the filters.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {documents.map((d) => (
        <div key={d.id} className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="p-4" onClick={() => onView(d)}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-lg line-clamp-1">{d.title}</h3>
                <p className="text-sm text-muted-foreground font-mono">{d.documentNumber || "No ID"} • v{d.version}</p>
              </div>
              <ComplianceStatusBadge status={d.status} />
            </div>
            
            <div className="mt-3 text-sm flex flex-col gap-1 text-muted-foreground">
              <p><span className="font-medium text-foreground">Type:</span> {d.documentType}</p>
              <p><span className="font-medium text-foreground">Station:</span> {stationMap.get(d.stationId) || d.stationId}</p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div>
                  <p className="text-xs">Issue Date</p>
                  <p className="font-medium text-foreground">{formatDate(d.issueDate)}</p>
                </div>
                <div>
                  <p className="text-xs">Expiry Date</p>
                  <p className="font-medium text-foreground">{formatDate(d.expiryDate)}</p>
                </div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          <div className="p-2 bg-muted/20 flex gap-2">
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => onView(d)}>
              <Eye className="h-4 w-4 mr-2" /> View
            </Button>
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => onEdit(d)}>
              <Edit className="h-4 w-4 mr-2" /> Edit/Renew
            </Button>
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => onHistory(d)}>
              <History className="h-4 w-4 mr-2" /> History
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
