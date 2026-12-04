"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  RotateCcw,
  AlertCircle,
  Loader2,
  Building2,
  Clock,
  User,
  Scale,
} from "lucide-react";
import { PaymentReconciliation } from "@/types/sales";
import { FuelStation } from "@/types/station";
import { Shift } from "@/types/shift";
import { ManagedUser } from "@/types/user";
import { PaymentBreakdown } from "./PaymentBreakdown";
import { ReconciliationCategoryBadge } from "./ReconciliationStatusBadge";
import { getReconciliationCategory } from "../services/salesService";

interface ReconciliationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reconciliation: PaymentReconciliation | null;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onReconcile: (shiftId: string, notes?: string, reconciliationId?: string) => Promise<unknown>;
  onReturn: (shiftId: string, reason: string, reconciliationId?: string) => Promise<unknown>;
}

interface InnerReconciliationContentProps {
  reconciliation: PaymentReconciliation;
  stationMap: Map<string, FuelStation>;
  shiftMap: Map<string, Shift>;
  userMap: Map<string, ManagedUser>;
  onReconcile: (shiftId: string, notes?: string, reconciliationId?: string) => Promise<unknown>;
  onReturn: (shiftId: string, reason: string, reconciliationId?: string) => Promise<unknown>;
  onClose: () => void;
}

function InnerReconciliationContent({
  reconciliation,
  stationMap,
  shiftMap,
  userMap,
  onReconcile,
  onReturn,
  onClose,
}: InnerReconciliationContentProps) {
  const [actionType, setActionType] = React.useState<"RECONCILE" | "RETURN">("RECONCILE");
  const [notes, setNotes] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const station = stationMap.get(reconciliation.stationId);
  const shift = shiftMap.get(reconciliation.shiftId);
  const recorder = userMap.get(reconciliation.recordedBy);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const hasVariance = Math.abs(reconciliation.variance) > 0.01;
  const isShortage = reconciliation.variance < -0.01;

  const handleAction = async () => {
    setError(null);
    if (actionType === "RETURN" && (!notes || !notes.trim())) {
      setError("Please provide a reason when returning reconciliation for correction.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (actionType === "RECONCILE") {
        await onReconcile(reconciliation.shiftId, notes.trim() || undefined, reconciliation.id);
      } else {
        await onReturn(reconciliation.shiftId, notes.trim(), reconciliation.id);
      }
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Action failed. Please try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Shift Overview */}
      <div className="rounded-lg border bg-muted/30 p-3.5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">
              {station?.name || reconciliation.stationId}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-primary">
              {shift?.shiftCode || reconciliation.shiftId}
            </span>
            <ReconciliationCategoryBadge reconciliation={reconciliation} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
          <div className="flex items-center gap-1.5 truncate">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span>Attendant: {recorder?.name || reconciliation.recordedBy}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>Date: {shift?.shiftDate || "Today"}</span>
          </div>
        </div>

        {/* Financial Highlights */}
        <div className="rounded bg-background p-2.5 space-y-1.5 border">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Expected Sales:</span>
            <span className="font-mono font-bold text-foreground">
              {formatCurrency(reconciliation.expectedAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Recorded Collections:</span>
            <span className="font-mono font-bold text-foreground">
              {formatCurrency(reconciliation.recordedAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t font-semibold">
            <span>Reconciliation Variance:</span>
            <span
              className={`font-mono font-bold ${
                hasVariance
                  ? isShortage
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {formatCurrency(reconciliation.variance)}
            </span>
          </div>
        </div>
      </div>

      {/* Payment Tender Breakdown */}
      <PaymentBreakdown
        breakdown={reconciliation.paymentBreakdown}
        totalCollected={reconciliation.recordedAmount}
      />

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 rounded-md bg-destructive/10 border border-destructive/20 p-2.5 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Toggle */}
      <div className="flex items-center gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant={actionType === "RECONCILE" ? "default" : "outline"}
          onClick={() => setActionType("RECONCILE")}
          className={`text-xs flex-1 ${
            actionType === "RECONCILE"
              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
              : ""
          }`}
        >
          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
          Reconcile Shift
        </Button>
        <Button
          type="button"
          size="sm"
          variant={actionType === "RETURN" ? "destructive" : "outline"}
          onClick={() => setActionType("RETURN")}
          className="text-xs flex-1"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Return for Correction
        </Button>
      </div>

      {/* Manager Notes / Reason Input */}
      <div className="space-y-1.5">
        <Label htmlFor="reconcile-notes" className="text-xs font-semibold">
          {actionType === "RECONCILE"
            ? "Manager Verification Remarks (Optional)"
            : "Reason for Return (Required)"}
        </Label>
        <Textarea
          id="reconcile-notes"
          placeholder={
            actionType === "RECONCILE"
              ? "Enter verification notes or shift sign-off observations..."
              : "Specify what discrepancies need correction by the attendant..."
          }
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="text-xs"
        />
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
          className="text-xs"
        >
          Cancel
        </Button>

        {actionType === "RECONCILE" ? (
          <Button
            type="button"
            onClick={handleAction}
            disabled={isSubmitting}
            className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Confirm Reconciliation
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            onClick={handleAction}
            disabled={isSubmitting}
            className="text-xs gap-1.5"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" />
            )}
            Return for Correction
          </Button>
        )}
      </DialogFooter>
    </div>
  );
}

export function ReconciliationDialog({
  open,
  onOpenChange,
  reconciliation,
  stationMap,
  shiftMap,
  userMap,
  onReconcile,
  onReturn,
}: ReconciliationDialogProps) {
  if (!reconciliation) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Scale className="h-5 w-5 text-primary" />
            {getReconciliationCategory(reconciliation) === "Lubricants"
              ? "Lubricants Reconciliation Sign-off"
              : "Shift Reconciliation Sign-off"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {getReconciliationCategory(reconciliation) === "Lubricants"
              ? "Review shift lubricant sales, tender collections, and approve reconciliation or return for discrepancy resolution."
              : "Review shift fuel sales, tender collections, and approve reconciliation or return for discrepancy resolution."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerReconciliationContent
            key={reconciliation.id}
            reconciliation={reconciliation}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            onReconcile={onReconcile}
            onReturn={onReturn}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
