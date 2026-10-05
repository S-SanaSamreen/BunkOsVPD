"use client";

import * as React from "react";
import { Eye, ShieldCheck, Truck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FuelReceipt } from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelReceiptStatusBadge } from "./FuelReceiptStatusBadge";

interface FuelReceiptMobileCardListProps {
  receipts: FuelReceipt[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  onViewDetails: (receipt: FuelReceipt) => void;
  onVerify?: (receipt: FuelReceipt) => void;
  isDealer: boolean;
  isManager: boolean;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatVariance(v: number): React.ReactNode {
  if (v === 0) return <span className="text-muted-foreground">0 L</span>;
  const sign = v > 0 ? "+" : "";
  const color = v < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400";
  return (
    <span className={`font-medium ${color}`}>
      {sign}{v.toLocaleString("en-IN")} L
    </span>
  );
}

export function FuelReceiptMobileCardList({
  receipts,
  stationMap,
  tankMap,
  onViewDetails,
  onVerify,
  isDealer,
  isManager,
}: FuelReceiptMobileCardListProps) {
  return (
    <div className="md:hidden flex flex-col gap-3">
      {receipts.map((receipt) => {
        const station = stationMap.get(receipt.stationId);
        const tank = tankMap.get(receipt.receivingTankId);
        const canVerify =
          isManager &&
          (receipt.status === "Received" ||
            receipt.status === "Under Verification" ||
            receipt.status === "Discrepancy");

        return (
          <Card
            key={receipt.id}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => onViewDetails(receipt)}
          >
            <CardContent className="p-4">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <Truck className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold font-mono">
                      {receipt.deliveryNumber}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(receipt.deliveryDate)}
                    </p>
                  </div>
                </div>
                <FuelReceiptStatusBadge status={receipt.status} />
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm mb-3">
                <div>
                  <span className="text-xs text-muted-foreground">Supplier</span>
                  <p className="font-medium truncate">{receipt.supplierCode}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Fuel Type</span>
                  <p className="font-medium">{receipt.fuelType.code}</p>
                </div>
                {isDealer && (
                  <div>
                    <span className="text-xs text-muted-foreground">Station</span>
                    <p className="font-medium truncate">
                      {station?.name || receipt.stationId}
                    </p>
                  </div>
                )}
                <div>
                  <span className="text-xs text-muted-foreground">Tank</span>
                  <p className="font-medium">
                    {tank?.tankNumber || receipt.receivingTankId}
                  </p>
                </div>
              </div>

              {/* Quantity Row */}
              <div className="flex items-center justify-between bg-muted/30 rounded-lg p-2 mb-3">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Expected</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {receipt.expectedQuantity.toLocaleString("en-IN")} L
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Received</p>
                  <p className="text-sm font-semibold tabular-nums">
                    {receipt.receivedQuantity.toLocaleString("en-IN")} L
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Variance</p>
                  <p className="text-sm tabular-nums">
                    {formatVariance(receipt.variance)}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-8"
                  onClick={() => onViewDetails(receipt)}
                >
                  <Eye className="h-3.5 w-3.5 mr-1" />
                  View Details
                </Button>
                {canVerify && onVerify && (
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1 h-8"
                    onClick={() => onVerify(receipt)}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                    Verify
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
