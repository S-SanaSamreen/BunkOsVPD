"use client";

import * as React from "react";
import {
  Clock,
  User,
  Eye,
  CheckCircle2,
  Edit3,
  Scale,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ReconciliationStatusBadge,
  ReconciliationCategoryBadge,
} from "./ReconciliationStatusBadge";
import { PaymentReconciliation } from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";

interface SalesMobileCardListProps {
  reconciliations: PaymentReconciliation[];
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onViewDetails: (reconciliation: PaymentReconciliation) => void;
  onOpenReconciliation?: (reconciliation: PaymentReconciliation) => void;
  onEditSales?: (reconciliation: PaymentReconciliation) => void;
  userRole?: string | null;
}

export function SalesMobileCardList({
  reconciliations,
  stationMap,
  shiftMap,
  userMap,
  onViewDetails,
  onOpenReconciliation,
  onEditSales,
  userRole,
}: SalesMobileCardListProps) {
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
    <div className="space-y-3 md:hidden">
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
          <Card
            key={rec.id}
            className="overflow-hidden border shadow-sm transition-all hover:border-primary/50"
            onClick={() => onViewDetails(rec)}
          >
            <CardContent className="p-4 space-y-3">
              {/* Header: Shift & Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-semibold text-sm text-foreground leading-tight">
                        {shift?.shiftCode || rec.shiftId}
                      </h4>
                      <ReconciliationCategoryBadge reconciliation={rec} />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {station?.name || rec.stationId}
                    </p>
                  </div>
                </div>
                <ReconciliationStatusBadge status={rec.status} />
              </div>

              {/* Financial Summary Card */}
              <div className="rounded-lg bg-muted/40 p-3 space-y-2 border border-border/50">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Expected Sales:</span>
                  <span className="font-mono font-bold text-foreground">
                    {formatCurrency(rec.expectedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Recorded Collections:</span>
                  <span className="font-mono font-bold text-foreground">
                    {formatCurrency(rec.recordedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-border/50">
                  <span className="font-semibold text-foreground">Variance:</span>
                  <span
                    className={`font-mono font-bold px-2 py-0.5 rounded-full text-xs ${
                      hasVariance
                        ? isShortage
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    }`}
                  >
                    {formatCurrency(rec.variance)}
                  </span>
                </div>
              </div>

              {/* Return Reason Banner */}
              {rec.status === "Returned" && rec.returnReason && (
                <div className="flex items-start gap-2 rounded-md bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[11px]">Returned for Correction:</p>
                    <p className="text-destructive/90">{rec.returnReason}</p>
                  </div>
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                <div className="flex items-center gap-1.5 truncate">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{recorder?.name || rec.recordedBy}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>{new Date(rec.createdAt).toLocaleDateString("en-IN")}</span>
                </div>
              </div>

              {/* Actions */}
              <div
                className="flex items-center justify-end gap-2 pt-2 border-t border-border/50"
                onClick={(e) => e.stopPropagation()}
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => onViewDetails(rec)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </Button>

                {canEdit && onEditSales && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90"
                    onClick={() => onEditSales(rec)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}

                {canReconcile && onOpenReconciliation && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => onOpenReconciliation(rec)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Reconcile
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
