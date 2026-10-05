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
import { MeterReadingType, MeterReadingStatus } from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { UserRole } from "@/types/common";

interface MeterReadingToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  readingTypeFilter: MeterReadingType | "ALL";
  onReadingTypeFilterChange: (value: MeterReadingType | "ALL") => void;
  statusFilter: MeterReadingStatus | "ALL";
  onStatusFilterChange: (value: MeterReadingStatus | "ALL") => void;
  stationFilter: string | "ALL";
  onStationFilterChange: (value: string | "ALL") => void;
  shiftFilter: string | "ALL";
  onShiftFilterChange: (value: string | "ALL") => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  stations: FuelStation[];
  shifts: Shift[];
  onRefresh: () => void;
  onRecordReadings?: () => void;
  isRefreshing?: boolean;
  role: UserRole | null;
}

export function MeterReadingToolbar({
  searchQuery,
  onSearchChange,
  readingTypeFilter,
  onReadingTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
  stationFilter,
  onStationFilterChange,
  shiftFilter,
  onShiftFilterChange,
  dateFilter,
  onDateFilterChange,
  stations,
  shifts,
  onRefresh,
  onRecordReadings,
  isRefreshing = false,
  role,
}: MeterReadingToolbarProps) {
  const showStationFilter = role === "DEALER_OWNER" || stations.length > 1;
  const hasActiveFilters =
    searchQuery !== "" ||
    readingTypeFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    stationFilter !== "ALL" ||
    shiftFilter !== "ALL" ||
    dateFilter !== "";

  const clearAllFilters = () => {
    onSearchChange("");
    onReadingTypeFilterChange("ALL");
    onStatusFilterChange("ALL");
    onStationFilterChange("ALL");
    onShiftFilterChange("ALL");
    onDateFilterChange("");
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Search & Filter Controls */}
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search shift, nozzle, attendant..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 text-sm bg-background border-border"
            aria-label="Search meter readings"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Reading Type Filter (Opening / Closing) */}
        <div className="w-[145px]">
          <Select
            value={readingTypeFilter}
            onValueChange={(val) => onReadingTypeFilterChange(val as MeterReadingType | "ALL")}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by reading type">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="All Types" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Types</SelectItem>
              <SelectItem value="OPENING">Opening</SelectItem>
              <SelectItem value="CLOSING">Closing</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Status Filter */}
        <div className="w-[155px]">
          <Select
            value={statusFilter}
            onValueChange={(val) => onStatusFilterChange(val as MeterReadingStatus | "ALL")}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by reading status">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="Submitted">Submitted</SelectItem>
              <SelectItem value="Under Verification">Under Verification</SelectItem>
              <SelectItem value="Verified">Verified</SelectItem>
              <SelectItem value="Returned">Returned</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Station Filter (if applicable) */}
        {showStationFilter && (
          <div className="w-[170px]">
            <Select value={stationFilter} onValueChange={onStationFilterChange}>
              <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by station">
                <SelectValue placeholder="All Stations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Stations</SelectItem>
                {stations.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Shift Filter */}
        <div className="w-[175px]">
          <Select value={shiftFilter} onValueChange={onShiftFilterChange}>
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by shift">
              <SelectValue placeholder="All Shifts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Shifts</SelectItem>
              {shifts.map((sh) => (
                <SelectItem key={sh.id} value={sh.id}>
                  {sh.shiftCode} ({sh.shiftDate})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Date Filter */}
        <div className="relative flex items-center">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value)}
            className="h-9 text-xs bg-background border-border w-[140px]"
            aria-label="Filter by recorded date"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => onDateFilterChange("")}
              className="absolute right-7 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Clear date filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Reset Filter */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <X className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 px-3 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          aria-label="Refresh meter readings"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>

        {onRecordReadings && (
          <Button
            onClick={onRecordReadings}
            size="sm"
            className="h-9 gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Record meter readings"
          >
            <Plus className="h-4 w-4" />
            <span>Record Readings</span>
          </Button>
        )}
      </div>
    </div>
  );
}
