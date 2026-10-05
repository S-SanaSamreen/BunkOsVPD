import * as React from "react";
import { Search, Plus, RefreshCw, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FuelDispensingStatus } from "@/types/fuel-dispensing";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { UserRole } from "@/types/common";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

interface FuelDispensingToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: FuelDispensingStatus | "ALL";
  onStatusFilterChange: (value: FuelDispensingStatus | "ALL") => void;
  fuelTypeFilter: string | "ALL";
  onFuelTypeFilterChange: (value: string | "ALL") => void;
  stationFilter: string | "ALL";
  onStationFilterChange: (value: string | "ALL") => void;
  shiftFilter: string | "ALL";
  onShiftFilterChange: (value: string | "ALL") => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  stations: FuelStation[];
  shifts: Shift[];
  onRefresh: () => void;
  onRecordDispensing?: () => void;
  isRefreshing?: boolean;
  role: UserRole | null;
}

export function FuelDispensingToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  fuelTypeFilter,
  onFuelTypeFilterChange,
  stationFilter,
  onStationFilterChange,
  shiftFilter,
  onShiftFilterChange,
  dateFilter,
  onDateFilterChange,
  stations,
  shifts,
  onRefresh,
  onRecordDispensing,
  isRefreshing = false,
  role,
}: FuelDispensingToolbarProps) {
  const showStationFilter = role === "DEALER_OWNER" || stations.length > 1;
  const hasActiveFilters =
    searchQuery !== "" ||
    statusFilter !== "ALL" ||
    fuelTypeFilter !== "ALL" ||
    stationFilter !== "ALL" ||
    shiftFilter !== "ALL" ||
    dateFilter !== "";

  const handleClearFilters = () => {
    onSearchChange("");
    onStatusFilterChange("ALL");
    onFuelTypeFilterChange("ALL");
    onStationFilterChange("ALL");
    onShiftFilterChange("ALL");
    onDateFilterChange("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search shift, dispenser, nozzle, fuel..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        {/* Primary Action Button */}
        {onRecordDispensing && (
          <Button
            onClick={onRecordDispensing}
            size="sm"
            className="gap-1.5 text-xs bg-primary hover:bg-primary/90 shrink-0"
          >
            <Plus className="h-4 w-4" />
            Record Dispensing
          </Button>
        )}
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
          <Filter className="h-3.5 w-3.5" />
          <span>Filters:</span>
        </div>

        {/* Station Filter */}
        {showStationFilter && (
          <Select value={stationFilter} onValueChange={onStationFilterChange}>
            <SelectTrigger className="h-8 w-[160px] text-xs">
              <SelectValue placeholder="All Stations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                All Stations
              </SelectItem>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-xs">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Shift Filter */}
        <Select value={shiftFilter} onValueChange={onShiftFilterChange}>
          <SelectTrigger className="h-8 w-[160px] text-xs">
            <SelectValue placeholder="All Shifts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs">
              All Shifts
            </SelectItem>
            {shifts.map((s) => (
              <SelectItem key={s.id} value={s.id} className="text-xs">
                {s.shiftCode} ({s.name})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Fuel Type Filter */}
        <Select value={fuelTypeFilter} onValueChange={onFuelTypeFilterChange}>
          <SelectTrigger className="h-8 w-[140px] text-xs">
            <SelectValue placeholder="All Fuel Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs">
              All Fuel Types
            </SelectItem>
            {MOCK_FUEL_TYPES.map((ft) => (
              <SelectItem key={ft.id} value={ft.id} className="text-xs">
                {ft.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Status Filter */}
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="h-8 w-[140px] text-xs">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL" className="text-xs">
              All Statuses
            </SelectItem>
            <SelectItem value="Draft" className="text-xs">
              Draft
            </SelectItem>
            <SelectItem value="Submitted" className="text-xs">
              Submitted
            </SelectItem>
            <SelectItem value="Under Review" className="text-xs">
              Under Review
            </SelectItem>
            <SelectItem value="Reviewed" className="text-xs">
              Reviewed
            </SelectItem>
          </SelectContent>
        </Select>

        {/* Date Filter */}
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => onDateFilterChange(e.target.value)}
          className="h-8 w-[140px] text-xs"
        />

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}

        <div className="ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>
    </div>
  );
}
