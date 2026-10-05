import * as React from "react";
import { ReportFilter, ReportCategory } from "@/types/reports";
import { FuelStation } from "@/types/station";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

interface ReportFilterBarProps {
  category: ReportCategory;
  onCategoryChange: (c: ReportCategory) => void;
  filter: ReportFilter;
  onFilterChange: (f: Partial<ReportFilter>) => void;
  stations: FuelStation[];
  isDealer: boolean;
  onApply: () => void;
}

const CATEGORIES: { value: ReportCategory; label: string }[] = [
  { value: "SALES", label: "Sales Report" },
  { value: "PAYMENT_RECONCILIATION", label: "Payment Reconciliation Report" },
  { value: "FUEL_DISPENSING", label: "Fuel Dispensing Report" },
  { value: "METER_READING", label: "Meter Reading Report" },
  { value: "FUEL_INVENTORY", label: "Fuel Inventory Report" },
  { value: "FUEL_RECEIPT", label: "Fuel Receipt / Delivery Report" },
  { value: "SHIFT", label: "Shift Report" },
  { value: "CREDIT", label: "Credit & Receivables Report" },
  { value: "MAINTENANCE", label: "Maintenance Report" },
  { value: "AUDIT", label: "Audit / Reconciliation Report" },
];

export function ReportFilterBar({
  category,
  onCategoryChange,
  filter,
  onFilterChange,
  stations,
  isDealer,
  onApply
}: ReportFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 bg-card p-4 rounded-lg border border-border">
      <div className="flex flex-col sm:flex-row gap-3 items-end">
        <div className="space-y-1.5 flex-1 min-w-[200px]">
          <label className="text-xs font-semibold text-muted-foreground uppercase">Report Type</label>
          <Select
            value={category}
            onValueChange={(val) => onCategoryChange(val as ReportCategory)}
          >
            <SelectTrigger className="w-full bg-background font-medium">
              <SelectValue placeholder="Select Report" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isDealer && (
          <div className="space-y-1.5 flex-1 min-w-[150px]">
            <label className="text-xs font-semibold text-muted-foreground uppercase">Station</label>
            <Select
              value={filter.stationId || "ALL"}
              onValueChange={(val) => onFilterChange({ stationId: val })}
            >
              <SelectTrigger className="w-full bg-background">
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

        <div className="space-y-1.5 flex-1 min-w-[130px]">
          <label className="text-xs font-semibold text-muted-foreground uppercase">Date From</label>
          <Input 
            type="date" 
            value={filter.dateFrom || ""} 
            onChange={(e) => onFilterChange({ dateFrom: e.target.value })}
            className="bg-background"
          />
        </div>
        
        <div className="space-y-1.5 flex-1 min-w-[130px]">
          <label className="text-xs font-semibold text-muted-foreground uppercase">Date To</label>
          <Input 
            type="date" 
            value={filter.dateTo || ""} 
            onChange={(e) => onFilterChange({ dateTo: e.target.value })}
            className="bg-background"
          />
        </div>

        <Button onClick={onApply} className="bg-primary hover:bg-primary/90 mt-2 sm:mt-0">
          <Play className="h-4 w-4 mr-2" /> Generate
        </Button>
      </div>
      
      {/* Additional advanced filters could expand here based on selected report type */}
      <div className="flex flex-wrap gap-3 pt-2">
         {/* Placeholder for fuel type, shift, etc. - dynamically shown based on category */}
         {["SALES", "FUEL_INVENTORY", "FUEL_DISPENSING", "FUEL_RECEIPT"].includes(category) && (
            <Select
              value={filter.fuelType || "ALL"}
              onValueChange={(val) => onFilterChange({ fuelType: val })}
            >
              <SelectTrigger className="w-[150px] bg-background h-8 text-xs">
                <SelectValue placeholder="Fuel Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Fuels</SelectItem>
                <SelectItem value="MS">MS (Petrol)</SelectItem>
                <SelectItem value="HSD">HSD (Diesel)</SelectItem>
              </SelectContent>
            </Select>
         )}
      </div>
    </div>
  );
}
