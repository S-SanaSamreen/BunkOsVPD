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
import { ShiftStatus } from "@/types/shift";
import { FuelStation } from "@/types/station";
import { UserRole } from "@/types/common";

interface ShiftToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: ShiftStatus | "ALL";
  onStatusFilterChange: (value: ShiftStatus | "ALL") => void;
  stationFilter: string | "ALL";
  onStationFilterChange: (value: string | "ALL") => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  stations: FuelStation[];
  onRefresh: () => void;
  onAddShift?: () => void;
  canCreateShift: boolean;
  isRefreshing?: boolean;
  role: UserRole | null;
}

export function ShiftToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  stationFilter,
  onStationFilterChange,
  dateFilter,
  onDateFilterChange,
  stations,
  onRefresh,
  onAddShift,
  canCreateShift,
  isRefreshing = false,
  role,
}: ShiftToolbarProps) {
  const showStationFilter = role === "DEALER_OWNER" || stations.length > 1;
  const hasActiveFilters = searchQuery !== "" || statusFilter !== "ALL" || stationFilter !== "ALL" || dateFilter !== "";

  const clearAllFilters = () => {
    onSearchChange("");
    onStatusFilterChange("ALL");
    onStationFilterChange("ALL");
    onDateFilterChange("");
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Search & Filter Group */}
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search code, name, station..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 text-sm bg-background border-border"
            aria-label="Search shifts"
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

        {/* Status Filter */}
        <div className="w-[170px]">
          <Select
            value={statusFilter}
            onValueChange={(val) => onStatusFilterChange(val as ShiftStatus | "ALL")}
          >
            <SelectTrigger className="h-9 text-xs bg-background border-border" aria-label="Filter by shift status">
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="All Status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="Scheduled">Scheduled</SelectItem>
              <SelectItem value="Open">Open (Live)</SelectItem>
              <SelectItem value="Submitted">Submitted</SelectItem>
              <SelectItem value="Under Verification">Under Verification</SelectItem>
              <SelectItem value="Verified">Verified</SelectItem>
              <SelectItem value="Closed">Closed</SelectItem>
              <SelectItem value="Cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Station Filter (if applicable) */}
        {showStationFilter && (
          <div className="w-[180px]">
            <Select
              value={stationFilter}
              onValueChange={onStationFilterChange}
            >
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

        {/* Date Filter */}
        <div className="relative flex items-center">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value)}
            className="h-9 text-xs bg-background border-border w-[145px]"
            aria-label="Filter by shift date"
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

      {/* Actions */}
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 px-3 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          aria-label="Refresh shift list"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>

        {canCreateShift && onAddShift && (
          <Button
            onClick={onAddShift}
            size="sm"
            className="h-9 gap-1.5 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-2xs"
            aria-label="Create new shift"
          >
            <Plus className="h-4 w-4" />
            <span>Create Shift</span>
          </Button>
        )}
      </div>
    </div>
  );
}
