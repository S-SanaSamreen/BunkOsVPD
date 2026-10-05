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
import { ReconciliationFilter, ReconciliationStatus, ReconciliationType, AuditSeverity } from "@/types/audit";
import { FuelStation } from "@/types/station";

interface ReconciliationToolbarProps {
  filter: ReconciliationFilter;
  onFilterChange: (filter: Partial<ReconciliationFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
}

export function ReconciliationToolbar({ filter, onFilterChange, stations, isDealer }: ReconciliationToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-lg border border-border">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search reference IDs or shifts..."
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
          onValueChange={(val) => onFilterChange({ status: val as ReconciliationStatus | "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background shrink-0">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
            <SelectItem value="RESOLVED">Resolved</SelectItem>
            <SelectItem value="DISMISSED">Dismissed</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filter.reconciliationType || "ALL"}
          onValueChange={(val) => onFilterChange({ reconciliationType: val as ReconciliationType | "ALL" })}
        >
          <SelectTrigger className="w-[180px] bg-background shrink-0">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="METER_VARIANCE">Meter Variance</SelectItem>
            <SelectItem value="SALES_VARIANCE">Sales Variance</SelectItem>
            <SelectItem value="PAYMENT_VARIANCE">Payment Variance</SelectItem>
            <SelectItem value="INVENTORY_VARIANCE">Inventory Variance</SelectItem>
            <SelectItem value="FUEL_RECEIPT_VARIANCE">Receipt Variance</SelectItem>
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
