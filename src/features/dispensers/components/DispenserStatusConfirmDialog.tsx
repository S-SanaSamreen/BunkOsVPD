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
import { FuelDispenser } from "@/types/dispenser";

interface DispenserStatusConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dispenser: FuelDispenser | null;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
}

export function DispenserStatusConfirmDialog({
  open,
  onOpenChange,
  dispenser,
  onConfirm,
  isProcessing = false,
}: DispenserStatusConfirmDialogProps) {
  if (!dispenser) return null;

  const isDeactivating = dispenser.status === "Active";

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
                  ? `Deactivate Dispenser ${dispenser.dispenserNumber}?`
                  : `Reactivate Dispenser ${dispenser.dispenserNumber}?`}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {dispenser.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-xs text-muted-foreground space-y-2">
          {isDeactivating ? (
            <>
              <p>
                Deactivating this dispenser will mark all {dispenser.nozzles.length} connected
                nozzles as unavailable for new shift duty allocations and meter readings.
              </p>
              <div className="p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                Historical meter readings, past shift logs, and totalizer records for this
                dispenser will remain preserved.
              </div>
            </>
          ) : (
            <p>
              Reactivating this dispenser will restore its operational availability for
              fuel dispensing shifts and meter reading verifications.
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
              "Deactivate Dispenser"
            ) : (
              "Reactivate Dispenser"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
