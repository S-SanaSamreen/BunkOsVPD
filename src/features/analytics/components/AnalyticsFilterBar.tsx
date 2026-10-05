import * as React from "react";
import { AnalyticsFilter } from "@/types/analytics";
import { FuelStation } from "@/types/station";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface AnalyticsFilterBarProps {
  filter: AnalyticsFilter;
  onFilterChange: (f: Partial<AnalyticsFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
  onRefresh: () => void;
  loading: boolean;
}

export function AnalyticsFilterBar({
  filter,
  onFilterChange,
  stations,
  isDealer,
  onRefresh,
  loading
}: AnalyticsFilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card p-4 rounded-lg border border-border">
      <div className="flex items-center gap-3 w-full sm:w-auto">
        {isDealer && (
          <div className="space-y-1.5 flex-1 min-w-[180px]">
            <Select
              value={filter.stationId || "ALL"}
              onValueChange={(val) => onFilterChange({ stationId: val })}
            >
              <SelectTrigger className="w-full bg-background font-medium">
                <SelectValue placeholder="All Stations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Stations (Org View)</SelectItem>
                {stations.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-1.5 flex-1 min-w-[160px]">
          <Select
            value={filter.dateRange}
            onValueChange={(val: any) => onFilterChange({ dateRange: val })}
          >
            <SelectTrigger className="w-full bg-background font-medium">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODAY">Today</SelectItem>
              <SelectItem value="YESTERDAY">Yesterday</SelectItem>
              <SelectItem value="LAST_7_DAYS">Last 7 Days</SelectItem>
              <SelectItem value="LAST_30_DAYS">Last 30 Days</SelectItem>
              <SelectItem value="THIS_MONTH">This Month</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading} className="w-full sm:w-auto shrink-0">
        <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> 
        Refresh Data
      </Button>
    </div>
  );
}
