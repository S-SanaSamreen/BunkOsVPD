"use client";

import * as React from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Eye, ShieldCheck, AlertTriangle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { FuelReceipt, FuelReceiptSortField, FuelReceiptSortDirection } from "@/types/fuel-receipt";
import { FuelStation } from "@/types/station";
import { FuelTank } from "@/types/tank";
import { FuelReceiptStatusBadge } from "./FuelReceiptStatusBadge";

interface FuelReceiptTableProps {
  receipts: FuelReceipt[];
  stationMap: Map<string, FuelStation>;
  tankMap: Map<string, FuelTank>;
  sortField: FuelReceiptSortField;
  sortDirection: FuelReceiptSortDirection;
  onSort: (field: FuelReceiptSortField) => void;
  onViewDetails: (receipt: FuelReceipt) => void;
  onVerify?: (receipt: FuelReceipt) => void;
  onRecordDiscrepancy?: (receipt: FuelReceipt) => void;
  isDealer: boolean;
  isManager: boolean;
}

function SortIcon({
  field,
  sortField,
  sortDirection,
}: {
  field: FuelReceiptSortField;
  sortField: FuelReceiptSortField;
  sortDirection: FuelReceiptSortDirection;
}) {
  if (sortField !== field) {
    return <ArrowUpDown className="ml-1 h-3.5 w-3.5 text-muted-foreground/50" />;
  }
  return sortDirection === "asc" ? (
    <ArrowUp className="ml-1 h-3.5 w-3.5 text-foreground" />
  ) : (
    <ArrowDown className="ml-1 h-3.5 w-3.5 text-foreground" />
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatQuantity(qty: number): string {
  return qty.toLocaleString("en-IN") + " L";
}

function formatVariance(v: number): React.ReactNode {
  if (v === 0) return <span className="text-muted-foreground">0 L</span>;
  const sign = v > 0 ? "+" : "";
  const color = v < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400";
  return <span className={`font-medium ${color}`}>{sign}{v.toLocaleString("en-IN")} L</span>;
}

export function FuelReceiptTable({
  receipts,
  stationMap,
  tankMap,
  sortField,
  sortDirection,
  onSort,
  onViewDetails,
  onVerify,
  onRecordDiscrepancy,
  isDealer,
  isManager,
}: FuelReceiptTableProps) {
  return (
    <div className="hidden md:block rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="w-[130px]">
              <button
                className="flex items-center font-medium text-xs"
                onClick={() => onSort("deliveryNumber")}
              >
                Delivery No.
                <SortIcon field="deliveryNumber" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            <TableHead className="w-[110px]">
              <button
                className="flex items-center font-medium text-xs"
                onClick={() => onSort("deliveryDate")}
              >
                Date
                <SortIcon field="deliveryDate" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            {isDealer && (
              <TableHead className="w-[140px]">Station</TableHead>
            )}
            <TableHead className="w-[160px]">
              <button
                className="flex items-center font-medium text-xs"
                onClick={() => onSort("supplierName")}
              >
                Supplier
                <SortIcon field="supplierName" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            <TableHead className="w-[90px]">Tanker</TableHead>
            <TableHead className="w-[90px]">Fuel Type</TableHead>
            <TableHead className="w-[100px] text-right">
              <button
                className="flex items-center font-medium text-xs ml-auto"
                onClick={() => onSort("expectedQuantity")}
              >
                Expected
                <SortIcon field="expectedQuantity" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            <TableHead className="w-[100px] text-right">
              <button
                className="flex items-center font-medium text-xs ml-auto"
                onClick={() => onSort("receivedQuantity")}
              >
                Received
                <SortIcon field="receivedQuantity" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            <TableHead className="w-[100px] text-right">
              <button
                className="flex items-center font-medium text-xs ml-auto"
                onClick={() => onSort("variance")}
              >
                Variance
                <SortIcon field="variance" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            <TableHead className="w-[130px]">
              <button
                className="flex items-center font-medium text-xs"
                onClick={() => onSort("status")}
              >
                Status
                <SortIcon field="status" sortField={sortField} sortDirection={sortDirection} />
              </button>
            </TableHead>
            <TableHead className="w-[120px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {receipts.map((receipt) => {
            const station = stationMap.get(receipt.stationId);
            const canVerify =
              isManager &&
              (receipt.status === "Received" ||
                receipt.status === "Under Verification" ||
                receipt.status === "Discrepancy");
            const canRecordDiscrepancy =
              isManager &&
              receipt.variance !== 0 &&
              receipt.status !== "Verified" &&
              receipt.status !== "Returned" &&
              receipt.status !== "Discrepancy" &&
              receipt.status !== "Draft";

            return (
              <TableRow
                key={receipt.id}
                className="cursor-pointer hover:bg-muted/20 transition-colors"
                onClick={() => onViewDetails(receipt)}
              >
                <TableCell className="font-mono text-sm font-medium">
                  {receipt.deliveryNumber}
                </TableCell>
                <TableCell>
                  <div className="text-sm">{formatDate(receipt.deliveryDate)}</div>
                  <div className="text-xs text-muted-foreground">{formatTime(receipt.deliveryDate)}</div>
                </TableCell>
                {isDealer && (
                  <TableCell>
                    <div className="text-sm truncate max-w-[140px]" title={station?.name}>
                      {station?.name || receipt.stationId}
                    </div>
                  </TableCell>
                )}
                <TableCell>
                  <div className="text-sm truncate max-w-[160px]" title={receipt.supplierName}>
                    {receipt.supplierCode}
                  </div>
                  <div className="text-xs text-muted-foreground truncate max-w-[160px]">
                    {receipt.supplierName.length > 25
                      ? receipt.supplierName.slice(0, 25) + "..."
                      : receipt.supplierName}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {receipt.tankerNumber}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      receipt.fuelType.badgeVariant === "petrol"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                        : receipt.fuelType.badgeVariant === "diesel"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                        : "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300"
                    }`}
                  >
                    {receipt.fuelType.code}
                  </span>
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatQuantity(receipt.expectedQuantity)}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatQuantity(receipt.receivedQuantity)}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatVariance(receipt.variance)}
                </TableCell>
                <TableCell>
                  <FuelReceiptStatusBadge status={receipt.status} />
                </TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onViewDetails(receipt)}
                      title="View Details"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {canVerify && onVerify && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-emerald-600 hover:text-emerald-700"
                        onClick={() => onVerify(receipt)}
                        title="Verify / Return"
                      >
                        <ShieldCheck className="h-4 w-4" />
                      </Button>
                    )}
                    {canRecordDiscrepancy && onRecordDiscrepancy && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-rose-600 hover:text-rose-700"
                        onClick={() => onRecordDiscrepancy(receipt)}
                        title="Record Discrepancy"
                      >
                        <AlertTriangle className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
