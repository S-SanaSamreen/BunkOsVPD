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
import { AuditFilter, AuditEntityType, AuditActionType, AuditSeverity } from "@/types/audit";
import { FuelStation } from "@/types/station";

interface AuditToolbarProps {
  filter: AuditFilter;
  onFilterChange: (filter: Partial<AuditFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
}

export function AuditToolbar({ filter, onFilterChange, stations, isDealer }: AuditToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-lg border border-border">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search audit descriptions or entity IDs..."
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
          value={filter.entityType || "ALL"}
          onValueChange={(val) => onFilterChange({ entityType: val as AuditEntityType | "ALL" })}
        >
          <SelectTrigger className="w-[150px] bg-background shrink-0">
            <SelectValue placeholder="Entity Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Entities</SelectItem>
            <SelectItem value="SHIFT">Shift</SelectItem>
            <SelectItem value="METER_READING">Meter Reading</SelectItem>
            <SelectItem value="SALE">Sale</SelectItem>
            <SelectItem value="INVENTORY">Inventory</SelectItem>
            <SelectItem value="PAYMENT_RECONCILIATION">Payment Recon</SelectItem>
            <SelectItem value="USER">User</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filter.action || "ALL"}
          onValueChange={(val) => onFilterChange({ action: val as AuditActionType | "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background shrink-0">
            <SelectValue placeholder="Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Actions</SelectItem>
            <SelectItem value="CREATED">Created</SelectItem>
            <SelectItem value="UPDATED">Updated</SelectItem>
            <SelectItem value="SUBMITTED">Submitted</SelectItem>
            <SelectItem value="VERIFIED">Verified</SelectItem>
            <SelectItem value="RETURNED">Returned</SelectItem>
          </SelectContent>
        </Select>
        
        <Select
          value={filter.severity || "ALL"}
          onValueChange={(val) => onFilterChange({ severity: val as AuditSeverity | "ALL" })}
        >
          <SelectTrigger className="w-[130px] bg-background shrink-0">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Severities</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="CRITICAL">Critical</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
