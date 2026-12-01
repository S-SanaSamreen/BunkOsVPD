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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FuelPrice, FuelPriceUpdateItem } from "@/types/fuel-price";
import { IndianRupee, AlertCircle, Loader2, TrendingUp, TrendingDown } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface FuelPriceUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prices: FuelPrice[];
  preselectedFuelTypeId?: string | null;
  onSubmit: (params: {
    effectiveFrom: string;
    reason: string;
    updates: FuelPriceUpdateItem[];
  }) => Promise<void>;
  isMutating?: boolean;
}

function getDefaultLocalDateTime(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

function InnerPriceUpdateForm({
  prices,
  preselectedFuelTypeId,
  onSubmit,
  onCancel,
  isMutating,
}: {
  prices: FuelPrice[];
  preselectedFuelTypeId?: string | null;
  onSubmit: (params: {
    effectiveFrom: string;
    reason: string;
    updates: FuelPriceUpdateItem[];
  }) => Promise<void>;
  onCancel: () => void;
  isMutating: boolean;
}) {
  const targetPrices = React.useMemo(() => {
    if (preselectedFuelTypeId) {
      return prices.filter((p) => p.fuelType.id === preselectedFuelTypeId);
    }
    return prices;
  }, [prices, preselectedFuelTypeId]);

  const [effectiveFrom, setEffectiveFrom] = React.useState(
    getDefaultLocalDateTime
  );
  const [reason, setReason] = React.useState(
    "Daily 06:00 AM OMC retail selling price update"
  );
  const [rateInputs, setRateInputs] = React.useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      targetPrices.forEach((p) => {
        map[p.fuelType.id] = p.currentPrice.toFixed(2);
      });
      return map;
    }
  );
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!effectiveFrom) {
      setFormError("Please select an effective date and time.");
      return;
    }

    if (!reason.trim()) {
      setFormError("Please enter a reason or OMC circular reference.");
      return;
    }

    const updates: FuelPriceUpdateItem[] = [];
    let hasAtLeastOneChange = false;

    for (const p of targetPrices) {
      const raw = rateInputs[p.fuelType.id] ?? "";
      const num = parseFloat(raw);
      if (isNaN(num) || num <= 0 || num > 1000) {
        setFormError(
          `Please enter a valid price between 0.01 and 1000.00 for ${p.fuelType.name}.`
        );
        return;
      }
      const rounded = Math.round(num * 100) / 100;
      if (rounded !== p.currentPrice) {
        hasAtLeastOneChange = true;
      }
      updates.push({
        fuelTypeId: p.fuelType.id,
        newPrice: rounded,
      });
    }

    if (!hasAtLeastOneChange) {
      setFormError("Modify at least one fuel grade price before saving.");
      return;
    }

    try {
      await onSubmit({
        effectiveFrom: new Date(effectiveFrom).toISOString(),
        reason: reason.trim(),
        updates,
      });
      onCancel();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to update fuel prices."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{formError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="effective-from" required>
          Effective Date &amp; Time
        </Label>
        <Input
          id="effective-from"
          type="datetime-local"
          value={effectiveFrom}
          onChange={(e) => setEffectiveFrom(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
        {targetPrices.map((p) => {
          const valStr = rateInputs[p.fuelType.id] ?? "";
          const parsed = parseFloat(valStr);
          const diff = !isNaN(parsed)
            ? Math.round((parsed - p.currentPrice) * 100) / 100
            : 0;

          return (
            <div
              key={p.fuelType.id}
              className="rounded-lg border border-border bg-muted/20 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" size="sm">
                    {p.fuelType.code}
                  </Badge>
                  <span className="text-sm font-semibold text-foreground">
                    {p.fuelType.name}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground font-mono">
                  Current: {formatCurrency(p.currentPrice)} /{" "}
                  {p.unit === "Litres" ? "L" : p.unit}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="space-y-1">
                  <Label htmlFor={`price-${p.fuelType.id}`} required>
                    New Price (INR / {p.unit === "Litres" ? "L" : p.unit})
                  </Label>
                  <Input
                    id={`price-${p.fuelType.id}`}
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={valStr}
                    onChange={(e) => {
                      setFormError(null);
                      setRateInputs((prev) => ({
                        ...prev,
                        [p.fuelType.id]: e.target.value,
                      }));
                    }}
                    className="font-mono font-semibold"
                  />
                </div>

                <div className="flex items-center sm:justify-end pt-4 sm:pt-0">
                  {diff === 0 ? (
                    <Badge variant="neutral" size="sm">
                      No change
                    </Badge>
                  ) : diff > 0 ? (
                    <Badge
                      variant="warning"
                      size="sm"
                      className="gap-1 font-mono"
                    >
                      <TrendingUp className="h-3 w-3" />+{diff.toFixed(2)} INR
                    </Badge>
                  ) : (
                    <Badge
                      variant="success"
                      size="sm"
                      className="gap-1 font-mono"
                    >
                      <TrendingDown className="h-3 w-3" />
                      {diff.toFixed(2)} INR
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="price-reason" required>
          Revision Reason / OMC Circular Reference
        </Label>
        <Textarea
          id="price-reason"
          rows={2}
          placeholder="e.g. Daily 06:00 AM IOCL retail selling price circular..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isMutating}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating}>
          {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Publish Price Update
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FuelPriceUpdateDialog({
  open,
  onOpenChange,
  prices,
  preselectedFuelTypeId,
  onSubmit,
  isMutating = false,
}: FuelPriceUpdateDialogProps) {
  const formKey = `${open}-${preselectedFuelTypeId || "all"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-primary" />
            {preselectedFuelTypeId
              ? "Update Fuel Grade Rate"
              : "Daily Fuel Price Revision"}
          </DialogTitle>
          <DialogDescription>
            Update active forecourt selling prices (INR). All changes are logged
            to the station price revision audit trail.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InnerPriceUpdateForm
            key={formKey}
            prices={prices}
            preselectedFuelTypeId={preselectedFuelTypeId}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isMutating={isMutating}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
