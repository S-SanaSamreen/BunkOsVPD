import * as React from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComplianceFilter, ComplianceDocumentStatus, ComplianceDocumentType } from "@/types/compliance";
import { FuelStation } from "@/types/station";

interface ComplianceToolbarProps {
  filter: ComplianceFilter;
  onFilterChange: (filter: Partial<ComplianceFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
}

export function ComplianceToolbar({ filter, onFilterChange, stations, isDealer }: ComplianceToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-lg border border-border">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search documents by title, ID or authority..."
          className="pl-9 bg-background"
          value={filter.search || ""}
          onChange={(e) => onFilterChange({ search: e.target.value })}
        />
      </div>

      <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
        {isDealer && (
          <Select
            value={filter.stationId || "ALL"}
            onValueChange={(val) => onFilterChange({ stationId: val })}
          >
            <SelectTrigger className="w-[150px] bg-background shrink-0">
              <SelectValue placeholder="Station" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Stations</SelectItem>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select
          value={filter.status || "ALL"}
          onValueChange={(val) => onFilterChange({ status: val as ComplianceDocumentStatus | "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background shrink-0">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="EXPIRING_SOON">Expiring Soon</SelectItem>
            <SelectItem value="EXPIRED">Expired</SelectItem>
            <SelectItem value="PENDING_RENEWAL">Pending Renewal</SelectItem>
            <SelectItem value="ARCHIVED">Archived</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filter.documentType || "ALL"}
          onValueChange={(val) => onFilterChange({ documentType: val as ComplianceDocumentType | "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background shrink-0">
            <SelectValue placeholder="Doc Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="LICENSE">License</SelectItem>
            <SelectItem value="CERTIFICATE">Certificate</SelectItem>
            <SelectItem value="INSURANCE">Insurance</SelectItem>
            <SelectItem value="INSPECTION">Inspection</SelectItem>
            <SelectItem value="PERMIT">Permit</SelectItem>
            <SelectItem value="SAFETY_DOCUMENT">Safety</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
