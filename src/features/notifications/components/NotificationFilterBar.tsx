import * as React from "react";
import { NotificationFilter } from "@/types/notification";
import { FuelStation } from "@/types/station";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CheckCheck } from "lucide-react";

interface NotificationFilterBarProps {
  filter: NotificationFilter;
  onFilterChange: (f: Partial<NotificationFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
  onMarkAllRead: () => void;
  unreadCount: number;
}

export function NotificationFilterBar({
  filter,
  onFilterChange,
  stations,
  isDealer,
  onMarkAllRead,
  unreadCount
}: NotificationFilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card p-4 rounded-lg border border-border">
      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
        <div className="space-y-1.5 flex-1 min-w-[140px]">
          <Select
            value={filter.status || "ALL"}
            onValueChange={(val: any) => onFilterChange({ status: val })}
          >
            <SelectTrigger className="w-full bg-background font-medium">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="UNREAD">Unread</SelectItem>
              <SelectItem value="READ">Read</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 flex-1 min-w-[140px]">
          <Select
            value={filter.severity || "ALL"}
            onValueChange={(val: any) => onFilterChange({ severity: val })}
          >
            <SelectTrigger className="w-full bg-background font-medium">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Severities</SelectItem>
              <SelectItem value="INFO">Info</SelectItem>
              <SelectItem value="WARNING">Warning</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isDealer && (
          <div className="space-y-1.5 flex-1 min-w-[160px]">
            <Select
              value={filter.stationId || "ALL"}
              onValueChange={(val) => onFilterChange({ stationId: val })}
            >
              <SelectTrigger className="w-full bg-background font-medium">
                <SelectValue placeholder="All Stations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Stations</SelectItem>
                {stations.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <Button 
        variant="outline" 
        size="sm" 
        onClick={onMarkAllRead} 
        disabled={unreadCount === 0}
        className="w-full sm:w-auto shrink-0 mt-2 sm:mt-0"
      >
        <CheckCheck className="h-4 w-4 mr-2" /> 
        Mark all as read
      </Button>
    </div>
  );
}
