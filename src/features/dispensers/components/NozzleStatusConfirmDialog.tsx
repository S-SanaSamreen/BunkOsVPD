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
import { FuelDispenser, FuelNozzle } from "@/types/dispenser";
import { NozzleBadge } from "./NozzleBadge";

interface NozzleStatusConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dispenser: FuelDispenser | null;
  nozzle: FuelNozzle | null;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
}

export function NozzleStatusConfirmDialog({
  open,
  onOpenChange,
  dispenser,
  nozzle,
  onConfirm,
  isProcessing = false,
}: NozzleStatusConfirmDialogProps) {
  if (!dispenser || !nozzle) return null;

  const isDeactivating = nozzle.status === "Active";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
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
                  ? `Deactivate Nozzle ${nozzle.nozzleNumber}?`
                  : `Reactivate Nozzle ${nozzle.nozzleNumber}?`}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                <span>Dispenser {dispenser.dispenserNumber}</span>
                <span>•</span>
                <NozzleBadge fuelType={nozzle.fuelType} size="sm" />
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-xs text-muted-foreground space-y-2">
          {isDeactivating ? (
            <p>
              Deactivating this nozzle will remove it from active shift duty allocation
              and opening meter reading prompts at Dispenser {dispenser.dispenserNumber}.
            </p>
          ) : (
            <p>
              Reactivating this nozzle will re-enable it for attendant shift assignments
              and totalizer meter recordings.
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
              "Deactivate Nozzle"
            ) : (
              "Reactivate Nozzle"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
