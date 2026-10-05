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
import { MaintenanceFilter, MaintenanceStatus, MaintenancePriority, MaintenanceAssetType } from "@/types/maintenance";
import { FuelStation } from "@/types/station";

interface MaintenanceToolbarProps {
  filter: MaintenanceFilter;
  onFilterChange: (filter: Partial<MaintenanceFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
}

export function MaintenanceToolbar({ filter, onFilterChange, stations, isDealer }: MaintenanceToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-lg border border-border">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search issues, descriptions or assets..."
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
          onValueChange={(val) => onFilterChange({ status: val as MaintenanceStatus | "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background shrink-0">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="REPORTED">Reported</SelectItem>
            <SelectItem value="ASSIGNED">Assigned</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="VERIFIED">Verified</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filter.priority || "ALL"}
          onValueChange={(val) => onFilterChange({ priority: val as MaintenancePriority | "ALL" })}
        >
          <SelectTrigger className="w-[130px] bg-background shrink-0">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Priorities</SelectItem>
            <SelectItem value="CRITICAL">Critical</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filter.assetType || "ALL"}
          onValueChange={(val) => onFilterChange({ assetType: val as MaintenanceAssetType | "ALL" })}
        >
          <SelectTrigger className="w-[130px] bg-background shrink-0">
            <SelectValue placeholder="Asset Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Assets</SelectItem>
            <SelectItem value="DISPENSER">Dispenser</SelectItem>
            <SelectItem value="NOZZLE">Nozzle</SelectItem>
            <SelectItem value="TANK">Tank</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
