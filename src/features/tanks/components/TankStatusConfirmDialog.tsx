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
import { FuelTank } from "@/types/tank";
import { NozzleBadge } from "@/features/dispensers/components/NozzleBadge";
import { formatVolume } from "@/lib/utils";

interface TankStatusConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tank: FuelTank | null;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
}

export function TankStatusConfirmDialog({
  open,
  onOpenChange,
  tank,
  onConfirm,
  isProcessing = false,
}: TankStatusConfirmDialogProps) {
  if (!tank) return null;

  const isDeactivating = tank.status === "Active";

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
                  ? `Deactivate Storage Tank ${tank.tankNumber}?`
                  : `Reactivate Storage Tank ${tank.tankNumber}?`}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                <span>{tank.name}</span>
                <span>•</span>
                <NozzleBadge fuelType={tank.fuelType} size="sm" />
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-2 text-xs text-muted-foreground space-y-2">
          {isDeactivating ? (
            <>
              <p>
                Deactivating this fuel storage tank ({formatVolume(tank.capacity)}) will mark it
                as unavailable for tanker decantations and automated stock level monitoring.
              </p>
              <div className="p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                Historical dip rod measurement logs, tanker receipt entries, and density
                calibration records for this tank will remain preserved.
              </div>
            </>
          ) : (
            <p>
              Reactivating this storage tank will restore its operational availability
              for fuel receipts, daily physical dip measurements, and inventory reconciliations.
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
              "Deactivate Tank"
            ) : (
              "Reactivate Tank"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
