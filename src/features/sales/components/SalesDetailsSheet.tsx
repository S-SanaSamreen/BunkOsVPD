"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  ReconciliationStatusBadge,
  ReconciliationCategoryBadge,
} from "./ReconciliationStatusBadge";
import { PaymentBreakdown } from "./PaymentBreakdown";
import {
  PaymentReconciliation,
  SaleRecord,
} from "@/types/sales";
import { LubricantSaleEntry } from "@/types/lubricants";
import { lubricantService, formatLubricantEntryQty } from "@/features/lubricants/services/lubricantService";
import { getReconciliationCategory } from "../services/salesService";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import {
  Building2,
  Clock,
  User,
  ShieldCheck,
  Edit3,
  Calendar,
  Scale,
  Fuel,
  Droplets,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface SalesDetailsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reconciliation: PaymentReconciliation | null;
  shiftSales: SaleRecord[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onOpenReconciliation?: (reconciliation: PaymentReconciliation) => void;
  onEditSales?: (reconciliation: PaymentReconciliation) => void;
  userRole?: string | null;
}

export function SalesDetailsSheet({
  open,
  onOpenChange,
  reconciliation,
  shiftSales,
  stationMap,
  shiftMap,
  userMap,
  onOpenReconciliation,
  onEditSales,
  userRole,
}: SalesDetailsSheetProps) {
  const [lubEntries, setLubEntries] = React.useState<LubricantSaleEntry[]>([]);
  const isLubricantsRec = !!reconciliation && getReconciliationCategory(reconciliation) === "Lubricants";
  const recStationId = reconciliation?.stationId;
  const recShiftId = reconciliation?.shiftId;

  React.useEffect(() => {
    if (!open || !recStationId || !recShiftId || !isLubricantsRec) return;
    let active = true;
    lubricantService
      .getEntries({ stationId: recStationId, shiftId: recShiftId })
      .then((items) => {
        if (active) setLubEntries(items);
      })
      .catch(() => {
        if (active) setLubEntries([]);
      });
    return () => {
      active = false;
    };
  }, [open, recStationId, recShiftId, isLubricantsRec]);

  if (!reconciliation) return null;

  const station = stationMap.get(reconciliation.stationId);
  const shift = shiftMap.get(reconciliation.shiftId);
  const recorder = userMap.get(reconciliation.recordedBy);
  const reconciler = reconciliation.reconciledBy ? userMap.get(reconciliation.reconciledBy) : null;

  const isManager = userRole === "STATION_MANAGER" || userRole === "DEALER_OWNER";
  const isAttendant = userRole === "PUMP_OPERATOR";
  const canReconcile =
    isManager &&
    (reconciliation.status === "Submitted" || reconciliation.status === "Under Reconciliation");
  const canEdit = isAttendant && (reconciliation.status === "Draft" || reconciliation.status === "Returned");

  const matchingSales = shiftSales.filter((s) => s.shiftId === reconciliation.shiftId);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const formatDateTime = (isoStr?: string) => {
    if (!isoStr) return "—";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date(isoStr));
    } catch {
      return isoStr;
    }
  };

  const hasVariance = Math.abs(reconciliation.variance) > 0.01;
  const isShortage = reconciliation.variance < -0.01;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-muted-foreground truncate">
              ID: {reconciliation.id}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <ReconciliationCategoryBadge reconciliation={reconciliation} />
              <ReconciliationStatusBadge status={reconciliation.status} />
            </div>
          </div>
          <SheetTitle className="text-lg font-bold flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            {isLubricantsRec ? "Lubricant Sales & Payment Reconciliation" : "Shift Sales & Payment Reconciliation"}
          </SheetTitle>
          <SheetDescription className="text-xs">
            Detailed inspection of fuel sales value, tender collections, and reconciliation variance.
          </SheetDescription>
        </SheetHeader>

        <div className="py-5 space-y-5">
          {/* Main Financial Balance Card */}
          <div className="rounded-xl border bg-gradient-to-br from-card to-muted/40 p-4 space-y-3 shadow-sm">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-border/50 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Expected Sales</span>
                <span className="font-mono font-bold text-base text-foreground">
                  {formatCurrency(reconciliation.expectedAmount)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Recorded Collections</span>
                <span className="font-mono font-bold text-base text-foreground">
                  {formatCurrency(reconciliation.recordedAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-foreground">Net Reconciliation Variance</span>
              <span
                className={`font-mono font-extrabold text-sm px-2.5 py-0.5 rounded-full ${
                  hasVariance
                    ? isShortage
                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {formatCurrency(reconciliation.variance)}
              </span>
            </div>
          </div>

          {/* Return Reason Banner if applicable */}
          {reconciliation.status === "Returned" && reconciliation.returnReason && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/25 p-3.5 space-y-1.5 text-xs text-destructive">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Manager Correction Reason</span>
              </div>
              <p className="text-destructive/90 pl-6">{reconciliation.returnReason}</p>
            </div>
          )}

          {/* Payment Collection Breakdown */}
          <PaymentBreakdown
            breakdown={reconciliation.paymentBreakdown}
            totalCollected={reconciliation.recordedAmount}
          />

          {/* Itemized Lubricant Sales Breakdown */}
          {isLubricantsRec && lubEntries.length > 0 && (
            <div className="rounded-lg border bg-card p-3.5 space-y-3">
              <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5 text-amber-600" />
                Sold Lubricant Items ({lubEntries.length})
              </h4>
              <div className="space-y-2">
                {lubEntries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md bg-muted/30 p-2.5 text-xs border"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{item.productName}</span>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        {item.packLabel} • Open {item.openingQty} / Close {item.closingQty} • Sold{" "}
                        {formatLubricantEntryQty(item)} @ ₹{item.unitRate}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-foreground">
                      {formatCurrency(item.totalAmount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Itemized Fuel Sales Breakdown */}
          {matchingSales.length > 0 && (
            <div className="rounded-lg border bg-card p-3.5 space-y-3">
              <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Fuel className="h-3.5 w-3.5 text-primary" />
                Dispensed Fuel Sales Items ({matchingSales.length})
              </h4>
              <div className="space-y-2">
                {matchingSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between rounded-md bg-muted/30 p-2.5 text-xs border"
                  >
                    <div>
                      <span className="font-semibold text-foreground">
                        {sale.fuelType.name}
                      </span>
                      <div className="text-[11px] text-muted-foreground">
                        {sale.quantity.toLocaleString("en-IN", { minimumFractionDigits: 2 })} {sale.unit} @ ₹{sale.ratePerUnit}/unit
                      </div>
                    </div>
                    <div className="font-mono font-bold text-foreground">
                      {formatCurrency(sale.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Station & Shift Details */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              Station & Shift Context
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground text-[11px] block">Station</span>
                <span className="font-semibold text-foreground">
                  {station?.name || reconciliation.stationId}
                </span>
                {station?.city && (
                  <span className="text-[11px] text-muted-foreground block">
                    {station.city}, {station.state}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted-foreground text-[11px] block">Shift</span>
                <span className="font-mono font-bold text-primary block">
                  {shift?.shiftCode || reconciliation.shiftId}
                </span>
                {shift?.name && (
                  <span className="text-[11px] text-muted-foreground block">
                    {shift.name} ({shift.startTime} - {shift.endTime})
                  </span>
                )}
              </div>
              {shift?.shiftDate && (
                <div className="col-span-2 flex items-center gap-1.5 text-xs text-muted-foreground pt-1 border-t">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>Shift Date: {shift.shiftDate}</span>
                </div>
              )}
            </div>
          </div>

          {/* Reconciliation Timeline */}
          <div className="rounded-lg border bg-card p-3.5 space-y-3">
            <h4 className="font-semibold text-xs text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Reconciliation Timeline & Notes
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start justify-between border-b pb-2">
                <div className="space-y-0.5">
                  <span className="text-muted-foreground text-[11px] block">Recorded By</span>
                  <div className="flex items-center gap-1 font-semibold text-foreground">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span>{recorder?.name || reconciliation.recordedBy}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground text-[11px] block">Recorded At</span>
                  <span className="font-mono text-[11px] text-foreground">
                    {formatDateTime(reconciliation.createdAt)}
                  </span>
                </div>
              </div>

              {reconciliation.reconciledBy && (
                <div className="flex items-start justify-between border-b pb-2">
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground text-[11px] block">Reconciled By</span>
                    <div className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{reconciler?.name || reconciliation.reconciledBy}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground text-[11px] block">Reconciled At</span>
                    <span className="font-mono text-[11px] text-foreground">
                      {formatDateTime(reconciliation.reconciledAt)}
                    </span>
                  </div>
                </div>
              )}

              {reconciliation.notes && (
                <div className="pt-1">
                  <span className="text-muted-foreground text-[11px] block">Operational Remarks</span>
                  <p className="text-foreground text-xs italic bg-muted/30 rounded p-2 mt-0.5">
                    &quot;{reconciliation.notes}&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t flex items-center justify-end gap-2">
          {canEdit && onEditSales && (
            <Button
              variant="default"
              size="sm"
              className="text-xs gap-1.5"
              onClick={() => {
                onOpenChange(false);
                onEditSales(reconciliation);
              }}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Collections
            </Button>
          )}

          {canReconcile && onOpenReconciliation && (
            <Button
              variant="default"
              size="sm"
              className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                onOpenChange(false);
                onOpenReconciliation(reconciliation);
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Reconcile Shift
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
