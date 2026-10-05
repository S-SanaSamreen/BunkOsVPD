"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  CheckCircle2,
  RotateCcw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  Clock,
  User,
  Fuel,
  Edit3,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MeterReadingStatusBadge } from "./MeterReadingStatusBadge";
import {
  MeterReading,
  MeterReadingSortField,
  MeterReadingSortDirection,
} from "@/types/meter-reading";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { FuelDispenser } from "@/types/dispenser";
import {
  TooltipProvider,
} from "@/components/ui/tooltip";

interface MeterReadingTableProps {
  readings: MeterReading[];
  sortField: MeterReadingSortField;
  sortDirection: MeterReadingSortDirection;
  onSort: (field: MeterReadingSortField) => void;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  getDispensersForStation: (stationId: string) => FuelDispenser[];
  onViewDetails: (reading: MeterReading) => void;
  onOpenVerification?: (reading: MeterReading, action: "VERIFY" | "RETURN") => void;
  onEditReading?: (reading: MeterReading) => void;
  userRole?: string | null;
}

export function MeterReadingTable({
  readings,
  sortField,
  sortDirection,
  onSort,
  stationMap,
  shiftMap,
  userMap,
  getDispensersForStation,
  onViewDetails,
  onOpenVerification,
  onEditReading,
  userRole,
}: MeterReadingTableProps) {
  const renderSortIcon = (field: MeterReadingSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" />
    );
  };

  const formatTimestamp = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(date);
    } catch {
      return isoStr;
    }
  };

  const formatReadingValue = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const getNozzleInfo = (reading: MeterReading) => {
    const dispensers = getDispensersForStation(reading.stationId);
    const dispenser = dispensers.find((d) => d.id === reading.dispenserId);
    const nozzle = dispenser?.nozzles.find((n) => n.id === reading.nozzleId);
    return {
      dispenserName: dispenser ? dispenser.name : reading.dispenserId,
      nozzleNumber: nozzle ? nozzle.nozzleNumber : reading.nozzleId,
      fuelType: nozzle?.fuelType?.name || "Fuel",
      fuelCode: nozzle?.fuelType?.code || "FUEL",
    };
  };

  return (
    <TooltipProvider>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-[180px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("stationId")}
                >
                  <span>Dispenser / Nozzle</span>
                  {renderSortIcon("stationId")}
                </button>
              </TableHead>

              <TableHead className="w-[200px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("shiftId")}
                >
                  <span>Station / Shift</span>
                  {renderSortIcon("shiftId")}
                </button>
              </TableHead>

              <TableHead className="w-[140px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("readingType")}
                >
                  <span>Type</span>
                  {renderSortIcon("readingType")}
                </button>
              </TableHead>

              <TableHead className="w-[160px] text-right">
                <button
                  type="button"
                  className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("readingValue")}
                >
                  <span>Reading (Units)</span>
                  {renderSortIcon("readingValue")}
                </button>
              </TableHead>

              <TableHead className="w-[200px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("recordedAt")}
                >
                  <span>Recorded By & At</span>
                  {renderSortIcon("recordedAt")}
                </button>
              </TableHead>

              <TableHead className="w-[150px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("status")}
                >
                  <span>Status</span>
                  {renderSortIcon("status")}
                </button>
              </TableHead>

              <TableHead className="w-[80px] text-right font-semibold text-xs text-foreground uppercase tracking-wider">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {readings.map((reading) => {
              const station = stationMap.get(reading.stationId);
              const shift = shiftMap.get(reading.shiftId);
              const recorder = userMap.get(reading.recordedBy);
              const nozzleInfo = getNozzleInfo(reading);

              const isOpening = reading.readingType === "OPENING";
              const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
              const isAttendant = userRole === "PUMP_OPERATOR";
              const canVerify =
                isManager &&
                (reading.status === "Submitted" || reading.status === "Under Verification");
              const canEdit =
                isAttendant &&
                (reading.status === "Draft" || reading.status === "Returned");

              return (
                <TableRow
                  key={reading.id}
                  className="hover:bg-muted/40 cursor-pointer transition-colors"
                  onClick={() => onViewDetails(reading)}
                >
                  {/* Dispenser & Nozzle */}
                  <TableCell className="font-medium" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <Fuel className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="font-semibold text-sm text-foreground">
                          {nozzleInfo.dispenserName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pl-5">
                        <span className="font-medium text-foreground">
                          Nozzle {nozzleInfo.nozzleNumber}
                        </span>
                        <span>•</span>
                        <span className="rounded bg-muted px-1.5 py-0.2 font-mono text-[11px]">
                          {nozzleInfo.fuelType}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Station & Shift */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[170px]" title={station?.name || reading.stationId}>
                          {station?.name || reading.stationId}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pl-5">
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {shift?.shiftCode || reading.shiftId}
                        </span>
                        {shift?.name && <span>({shift.name})</span>}
                      </div>
                    </div>
                  </TableCell>

                  {/* Type */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                        isOpening
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                          : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isOpening ? "bg-amber-500" : "bg-indigo-500"
                        }`}
                      />
                      {reading.readingType}
                    </span>
                  </TableCell>

                  {/* Reading Value */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col items-end">
                      <span className="font-mono font-bold text-sm text-foreground tracking-tight">
                        {formatReadingValue(reading.readingValue)}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-sans">
                        Units / Litres
                      </span>
                    </div>
                  </TableCell>

                  {/* Recorded By & At */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[140px]">
                          {recorder?.name || reading.recordedBy}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pl-5">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>{formatTimestamp(reading.recordedAt)}</span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-1">
                      <MeterReadingStatusBadge status={reading.status} />
                      {reading.status === "Returned" && reading.returnReason && (
                        <span className="text-[11px] text-destructive truncate max-w-[140px]" title={reading.returnReason}>
                          Reason: {reading.returnReason}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          aria-label={`Actions for reading ${reading.id}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => onViewDetails(reading)}>
                          <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                          View Details
                        </DropdownMenuItem>

                        {canEdit && onEditReading && (
                          <DropdownMenuItem onClick={() => onEditReading(reading)}>
                            <Edit3 className="mr-2 h-4 w-4 text-primary" />
                            Edit / Resubmit
                          </DropdownMenuItem>
                        )}

                        {canVerify && onOpenVerification && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onOpenVerification(reading, "VERIFY")}
                              className="text-emerald-600 dark:text-emerald-400 font-medium"
                            >
                              <CheckCircle2 className="mr-2 h-4 w-4" />
                              Verify Reading
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onOpenVerification(reading, "RETURN")}
                              className="text-destructive font-medium"
                            >
                              <RotateCcw className="mr-2 h-4 w-4" />
                              Return for Revision
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
}
