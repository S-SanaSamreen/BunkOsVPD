"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building2,
  User,
  Scale,
  Edit3,
  CheckCircle2,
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
import { ReconciliationStatusBadge } from "./ReconciliationStatusBadge";
import {
  PaymentReconciliation,
  SalesSortField,
  SalesSortDirection,
} from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { TooltipProvider } from "@/components/ui/tooltip";

interface SalesTableProps {
  reconciliations: PaymentReconciliation[];
  sortField: SalesSortField;
  sortDirection: SalesSortDirection;
  onSort: (field: SalesSortField) => void;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onViewDetails: (reconciliation: PaymentReconciliation) => void;
  onOpenReconciliation?: (reconciliation: PaymentReconciliation) => void;
  onEditSales?: (reconciliation: PaymentReconciliation) => void;
  userRole?: string | null;
}

export function SalesTable({
  reconciliations,
  sortField,
  sortDirection,
  onSort,
  stationMap,
  shiftMap,
  userMap,
  onViewDetails,
  onOpenReconciliation,
  onEditSales,
  userRole,
}: SalesTableProps) {
  const renderSortIcon = (field: SalesSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/60" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-primary" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-primary" />
    );
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";

  return (
    <TooltipProvider>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-[200px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("shiftId")}
                >
                  <span>Shift & Station</span>
                  {renderSortIcon("shiftId")}
                </button>
              </TableHead>

              <TableHead className="w-[180px]">
                <span className="font-semibold text-xs text-foreground uppercase tracking-wider">
                  Attendant
                </span>
              </TableHead>

              <TableHead className="w-[160px] text-right">
                <button
                  type="button"
                  className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("expectedAmount")}
                >
                  <span>Expected Sales</span>
                  {renderSortIcon("expectedAmount")}
                </button>
              </TableHead>

              <TableHead className="w-[160px] text-right">
                <button
                  type="button"
                  className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("recordedAmount")}
                >
                  <span>Collections</span>
                  {renderSortIcon("recordedAmount")}
                </button>
              </TableHead>

              <TableHead className="w-[150px] text-right">
                <button
                  type="button"
                  className="flex items-center justify-end gap-1.5 w-full font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("variance")}
                >
                  <span>Variance</span>
                  {renderSortIcon("variance")}
                </button>
              </TableHead>

              <TableHead className="w-[160px]">
                <button
                  type="button"
                  className="flex items-center gap-1.5 font-semibold text-xs text-foreground uppercase tracking-wider hover:text-primary transition-colors"
                  onClick={() => onSort("status")}
                >
                  <span>Reconciliation Status</span>
                  {renderSortIcon("status")}
                </button>
              </TableHead>

              <TableHead className="w-[80px] text-right font-semibold text-xs text-foreground uppercase tracking-wider">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {reconciliations.map((rec) => {
              const station = stationMap.get(rec.stationId);
              const shift = shiftMap.get(rec.shiftId);
              const recorder = userMap.get(rec.recordedBy);

              const hasVariance = Math.abs(rec.variance) > 0.01;
              const isShortage = rec.variance < -0.01;

              const canReconcile =
                isManager &&
                (rec.status === "Submitted" || rec.status === "Under Reconciliation");
              const canEdit =
                isAttendant && (rec.status === "Draft" || rec.status === "Returned");

              return (
                <TableRow
                  key={rec.id}
                  className="hover:bg-muted/40 cursor-pointer transition-colors"
                  onClick={() => onViewDetails(rec)}
                >
                  {/* Shift & Station */}
                  <TableCell className="font-medium" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <Scale className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="font-mono font-bold text-xs text-primary">
                          {shift?.shiftCode || rec.shiftId}
                        </span>
                        {shift?.name && (
                          <span className="text-xs text-muted-foreground">({shift.name})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground pl-5">
                        <Building2 className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[150px]">
                          {station?.name || rec.stationId}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Attendant */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                      <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate max-w-[140px]">
                        {recorder?.name || rec.recordedBy}
                      </span>
                    </div>
                  </TableCell>

                  {/* Expected Sales */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="font-mono font-bold text-sm text-foreground">
                      {formatCurrency(rec.expectedAmount)}
                    </div>
                  </TableCell>

                  {/* Recorded Collections */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="font-mono font-bold text-sm text-foreground">
                      {formatCurrency(rec.recordedAmount)}
                    </div>
                  </TableCell>

                  {/* Variance */}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <span
                      className={`font-mono font-bold text-xs px-2 py-0.5 rounded-full inline-block ${
                        hasVariance
                          ? isShortage
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                            : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {formatCurrency(rec.variance)}
                    </span>
                  </TableCell>

                  {/* Status */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-1">
                      <ReconciliationStatusBadge status={rec.status} />
                      {rec.status === "Returned" && rec.returnReason && (
                        <span className="text-[10px] text-destructive truncate max-w-[140px]" title={rec.returnReason}>
                          Reason: {rec.returnReason}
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
                          aria-label={`Actions for shift reconciliation ${rec.id}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onClick={() => onViewDetails(rec)}>
                          <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
                          View Details & Breakdown
                        </DropdownMenuItem>

                        {canEdit && onEditSales && (
                          <DropdownMenuItem onClick={() => onEditSales(rec)}>
                            <Edit3 className="mr-2 h-4 w-4 text-primary" />
                            Edit / Resubmit Collections
                          </DropdownMenuItem>
                        )}

                        {canReconcile && onOpenReconciliation && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onOpenReconciliation(rec)}
                              className="text-emerald-600 dark:text-emerald-400 font-medium"
                            >
                              <CheckCircle2 className="mr-2 h-4 w-4" />
                              Reconcile / Return Shift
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
