"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FuelReceiptFilter, FuelReceiptStatus } from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelSupplier } from "@/types/supplier";
import { FuelTypeRef } from "@/types/dispenser";

interface FuelReceiptToolbarProps {
  filter: FuelReceiptFilter;
  onFilterChange: (filter: FuelReceiptFilter) => void;
  stations: FuelStation[];
  suppliers: FuelSupplier[];
  fuelTypes: FuelTypeRef[];
  isDealer: boolean;
}

const RECEIPT_STATUSES: FuelReceiptStatus[] = [
  "Draft",
  "Received",
  "Under Verification",
  "Verified",
  "Discrepancy",
  "Returned",
];

export function FuelReceiptToolbar({
  filter,
  onFilterChange,
  stations,
  suppliers,
  fuelTypes,
  isDealer,
}: FuelReceiptToolbarProps) {
  const hasActiveFilters =
    (isDealer && filter.stationId && filter.stationId !== "ALL") ||
    (filter.supplierId && filter.supplierId !== "ALL") ||
    (filter.fuelTypeId && filter.fuelTypeId !== "ALL") ||
    (filter.status && filter.status !== "ALL") ||
    (filter.search && filter.search.trim().length > 0);

  const clearFilters = () => {
    onFilterChange({
      stationId: isDealer ? "ALL" : filter.stationId,
      supplierId: "ALL",
      fuelTypeId: "ALL",
      status: "ALL",
      search: "",
    });
  };

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:flex-wrap">
      {/* Search */}
      <div className="relative flex-1 min-w-[220px] max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search delivery, tanker, supplier..."
          value={filter.search || ""}
          onChange={(e) => onFilterChange({ ...filter, search: e.target.value })}
          className="pl-9 h-9"
        />
      </div>

      {/* Station filter (Dealer only) */}
      {isDealer && (
        <Select
          value={filter.stationId || "ALL"}
          onValueChange={(val) =>
            onFilterChange({ ...filter, stationId: val as string })
          }
        >
          <SelectTrigger className="w-[200px] h-9">
            <SelectValue placeholder="All Stations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Stations</SelectItem>
            {stations.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Supplier filter */}
      <Select
        value={filter.supplierId || "ALL"}
        onValueChange={(val) =>
          onFilterChange({ ...filter, supplierId: val as string })
        }
      >
        <SelectTrigger className="w-[200px] h-9">
          <SelectValue placeholder="All Suppliers" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All Suppliers</SelectItem>
          {suppliers.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name.length > 30 ? s.name.slice(0, 30) + "..." : s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Fuel Type filter */}
      <Select
        value={filter.fuelTypeId || "ALL"}
        onValueChange={(val) =>
          onFilterChange({ ...filter, fuelTypeId: val as string })
        }
      >
        <SelectTrigger className="w-[160px] h-9">
          <SelectValue placeholder="All Fuel Types" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All Fuel Types</SelectItem>
          {fuelTypes.map((ft) => (
            <SelectItem key={ft.id} value={ft.id}>
              {ft.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Status filter */}
      <Select
        value={filter.status || "ALL"}
        onValueChange={(val) =>
          onFilterChange({
            ...filter,
            status: val as FuelReceiptStatus | "ALL",
          })
        }
      >
        <SelectTrigger className="w-[180px] h-9">
          <SelectValue placeholder="All Statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All Statuses</SelectItem>
          {RECEIPT_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Clear filters */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearFilters}
          className="h-9 text-muted-foreground"
        >
          <X className="h-4 w-4 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}
