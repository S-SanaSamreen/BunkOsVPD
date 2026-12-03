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
import { TooltipProvider } from "@/components/ui/tooltip";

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

function fmt(val: number) {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
}

function fmtTime(isoStr: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: true,
    }).format(new Date(isoStr));
  } catch { return isoStr; }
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
  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";

  const renderSortIcon = (field: MeterReadingSortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    return sortDirection === "asc"
      ? <ArrowUp className="h-3.5 w-3.5 text-primary" />
      : <ArrowDown className="h-3.5 w-3.5 text-primary" />;
  };

  // ── MANAGER VIEW: one row per shift ──────────────────────────────────────
  if (isManager) {
    // Group readings by shiftId
    const shiftIds = Array.from(new Set(readings.map(r => r.shiftId)));

    return (
      <TooltipProvider>
        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  <button className="flex items-center gap-1.5 hover:text-primary" onClick={() => onSort("stationId")}>
                    Station / Shift {renderSortIcon("stationId")}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  Opening Reading
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  Closing Reading
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  <button className="flex items-center gap-1.5 hover:text-primary" onClick={() => onSort("recordedAt")}>
                    Recorded By {renderSortIcon("recordedAt")}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider">
                  <button className="flex items-center gap-1.5 hover:text-primary" onClick={() => onSort("status")}>
                    Status {renderSortIcon("status")}
                  </button>
                </TableHead>
                <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shiftIds.map(shiftId => {
                const shiftReadings = readings.filter(r => r.shiftId === shiftId);
                const opening = shiftReadings.find(r => r.readingType === "OPENING");
                const closing = shiftReadings.find(r => r.readingType === "CLOSING");
                const representative = opening || closing || shiftReadings[0];
                if (!representative) return null;

                const station = stationMap.get(representative.stationId);
                const shift = shiftMap.get(shiftId);
                const recorder = userMap.get(representative.recordedBy);

                // Overall status: prefer closing status, else opening
                const displayStatus = closing?.status || opening?.status || representative.status;
                const canVerify = opening?.status === "Submitted" || opening?.status === "Under Verification" ||
                                  closing?.status === "Submitted" || closing?.status === "Under Verification";

                return (
                  <TableRow key={shiftId} className="hover:bg-muted/40 transition-colors">
                    {/* Station / Shift */}
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate max-w-[160px]">{station?.name || representative.stationId}</span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-primary pl-5">
                          {shift?.shiftCode || shiftId}
                        </span>
                      </div>
                    </TableCell>

                    {/* Opening Reading */}
                    <TableCell>
                      {opening ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono font-bold text-sm">{fmt(opening.readingValue)}</span>
                          <span className="text-[10px] text-muted-foreground">{fmtTime(opening.recordedAt)}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* Closing Reading */}
                    <TableCell>
                      {closing ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono font-bold text-sm">{fmt(closing.readingValue)}</span>
                          <span className="text-[10px] text-muted-foreground">{fmtTime(closing.recordedAt)}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Pending</span>
                      )}
                    </TableCell>

                    {/* Recorded By */}
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate max-w-[130px]">{recorder?.name || representative.recordedBy}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground pl-5">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>{fmtTime(representative.recordedAt)}</span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <MeterReadingStatusBadge status={displayStatus} />
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {opening && (
                            <DropdownMenuItem onClick={() => onViewDetails(opening)}>
                              <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                              View Opening
                            </DropdownMenuItem>
                          )}
                          {closing && (
                            <DropdownMenuItem onClick={() => onViewDetails(closing)}>
                              <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                              View Closing
                            </DropdownMenuItem>
                          )}
                          {canVerify && onOpenVerification && opening && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => onOpenVerification(opening, "VERIFY")}
                                className="text-emerald-600 font-medium"
                              >
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Verify Readings
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => onOpenVerification(opening, "RETURN")}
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

  // ── ATTENDANT / DEALER VIEW: one row per reading (original) ──────────────
  return (
    <TooltipProvider>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("stationId")}>
                  Station / Shift {renderSortIcon("stationId")}
                </button>
              </TableHead>
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("readingType")}>
                  Type {renderSortIcon("readingType")}
                </button>
              </TableHead>
              <TableHead className="text-right">
                <button className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("readingValue")}>
                  Reading (Units) {renderSortIcon("readingValue")}
                </button>
              </TableHead>
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("recordedAt")}>
                  Recorded By & At {renderSortIcon("recordedAt")}
                </button>
              </TableHead>
              <TableHead>
                <button className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider hover:text-primary" onClick={() => onSort("status")}>
                  Status {renderSortIcon("status")}
                </button>
              </TableHead>
              <TableHead className="text-right font-semibold text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {readings.map(reading => {
              const station = stationMap.get(reading.stationId);
              const shift = shiftMap.get(reading.shiftId);
              const recorder = userMap.get(reading.recordedBy);
              const isOpening = reading.readingType === "OPENING";
              const canEdit = isAttendant && (reading.status === "Draft" || reading.status === "Returned");

              return (
                <TableRow key={reading.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => onViewDetails(reading)}>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[160px]">{station?.name || reading.stationId}</span>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-primary pl-5">
                        {shift?.shiftCode || reading.shiftId}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                      isOpening
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                        : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20"
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${isOpening ? "bg-amber-500" : "bg-indigo-500"}`} />
                      {reading.readingType}
                    </span>
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <span className="font-mono font-bold text-sm">{fmt(reading.readingValue)}</span>
                    <div className="text-[11px] text-muted-foreground">Units / Litres</div>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate max-w-[130px]">{recorder?.name || reading.recordedBy}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground pl-5">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>{fmtTime(reading.recordedAt)}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <MeterReadingStatusBadge status={reading.status} />
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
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
                            Edit / Resubmit
                          </DropdownMenuItem>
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
