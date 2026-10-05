"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FuelSupplier } from "@/types/supplier";

interface SupplierStatusConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: FuelSupplier | null;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
}

export function SupplierStatusConfirmDialog({
  open,
  onOpenChange,
  supplier,
  onConfirm,
  isProcessing = false,
}: SupplierStatusConfirmDialogProps) {
  if (!supplier) return null;

  const isDeactivating = supplier.status === "Active";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader className="text-left space-y-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                isDeactivating
                  ? "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                  : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
              }`}
            >
              {isDeactivating ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                {isDeactivating
                  ? `Deactivate Supplier ${supplier.code}?`
                  : `Reactivate Supplier ${supplier.code}?`}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {supplier.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-xs text-muted-foreground space-y-2">
          {isDeactivating ? (
            <>
              <p>
                Deactivating this fuel supplier will make it unavailable for new tanker
                delivery intake and invoice challan recording across all your stations.
              </p>
              <div className="p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                Historical tanker delivery records, invoice archives, density logs, and
                past decantation audit trails will remain permanently preserved.
              </div>
            </>
          ) : (
            <p>
              Reactivating this supplier will restore its availability for tanker deliveries,
              allowing station managers to select this OMC/depot when recording incoming fuel loads.
            </p>
          )}
        </div>

        <DialogFooter className="pt-3 border-t border-border flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
            className="h-9 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onConfirm}
            disabled={isProcessing}
            className={`h-9 px-4 font-medium ${
              isDeactivating
                ? "bg-rose-600 hover:bg-rose-700 text-white"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Processing...
              </>
            ) : isDeactivating ? (
              "Deactivate Supplier"
            ) : (
              "Reactivate Supplier"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
