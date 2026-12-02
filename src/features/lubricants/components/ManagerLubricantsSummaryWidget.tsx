"use client";

import * as React from "react";
import Link from "next/link";
import {
  Droplets,
  CheckCircle2,
  Gauge,
  ChevronRight,
  Package,
  Clock,
  CheckCheck,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LubricantCatalogInput, LubricantProduct } from "@/types/lubricants";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLubricants } from "../hooks/useLubricants";
import { formatLubricantBaseQty, formatLubricantEntryQty } from "../services/lubricantService";
import { LubricantStatusBadge } from "./LubricantStatusBadge";
import { LubricantCatalogFormDialog } from "./LubricantCatalogFormDialog";
import { useAuth } from "@/lib/auth/AuthContext";
import { ROUTES } from "@/lib/constants/routes";
import { formatCurrency } from "@/lib/utils";

interface ManagerLubricantsSummaryWidgetProps {
  stationId: string;
}

export function ManagerLubricantsSummaryWidget({
  stationId,
}: ManagerLubricantsSummaryWidgetProps) {
  const { user } = useAuth();
  const managerName = user?.fullName || "Station Manager";

  const {
    catalog,
    suggestions,
    entries,
    summary,
    isLoading,
    isMutating,
    setFilter,
    addCatalogProduct,
    updateCatalogProduct,
    deleteCatalogProduct,
    verifyEntry,
    verifyAllSubmitted,
  } = useLubricants({ stationId: stationId || "stn-01" });

  React.useEffect(() => {
    if (stationId) {
      setFilter((prev) => ({ ...prev, stationId }));
    }
  }, [stationId, setFilter]);

  const [catalogDialogOpen, setCatalogDialogOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] = React.useState<LubricantProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<LubricantProduct | null>(null);

  const handleConfirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    await deleteCatalogProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleSaveCatalogProduct = async (
    input: LubricantCatalogInput,
    editingId?: string
  ) => {
    if (editingId) {
      await updateCatalogProduct(editingId, input);
    } else {
      await addCatalogProduct(input);
    }
  };

  const recentEntries = React.useMemo(() => entries.slice(0, 6), [entries]);
  const pendingCount = summary?.pendingVerificationCount ?? 0;

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="p-4 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Droplets className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-sm font-semibold text-foreground">
                  Lubricants &amp; Additives
                </CardTitle>
                {pendingCount > 0 ? (
                  <Badge variant="warning" size="sm" className="text-[10px]">
                    <Clock className="h-3 w-3 mr-1" />
                    {pendingCount} Pending Review
                  </Badge>
                ) : (
                  <Badge variant="success" size="sm" className="text-[10px]">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    All Verified
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Station lubricant stock readings &amp; Bunk Lubricant Catalog ({catalog.length} items).
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={() => {
                setEditingProduct(null);
                setCatalogDialogOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Lubricant</span>
            </Button>
            {pendingCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1.5"
                disabled={isMutating}
                onClick={() => verifyAllSubmitted(stationId || "stn-01", managerName)}
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Verify All ({pendingCount})</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" asChild className="h-8 text-xs gap-1">
              <Link href={ROUTES.MANAGER.LUBRICANTS}>
                <span>Full Lubricants Ledger</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0 space-y-4">
        {/* Mini KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
              Total Lub Revenue
            </span>
            <span className="text-base font-bold font-mono text-foreground">
              {formatCurrency(summary?.totalRevenue ?? 0)}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Gauge className="h-3 w-3 text-primary" />
              Opening / Closing
            </span>
            <span className="text-base font-bold font-mono text-foreground">
              {summary?.totalOpeningQty ?? 0}{" "}
              <span className="text-xs font-normal text-muted-foreground">/</span>{" "}
              {summary?.totalClosingQty ?? 0}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
              Units Sold (Open − Close)
            </span>
            <span className="text-base font-bold font-mono text-foreground">
              {summary?.totalSoldQty ?? 0}
            </span>
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Package className="h-3 w-3 text-primary" />
              Volume / Packets
            </span>
            <span className="text-sm font-bold font-mono text-foreground block">
              {formatLubricantBaseQty(summary?.totalLiquidMl ?? 0, "ml")}
            </span>
            <span className="text-[10px] text-muted-foreground font-mono">
              {summary?.totalPacketsSold ?? 0} Packets •{" "}
              {formatLubricantBaseQty(summary?.totalGreaseGrams ?? 0, "g")} Grease
            </span>
          </div>
        </div>

        {/* Bunk Lubricant Catalog Quick List with Edit */}
        <div className="rounded-lg border border-border bg-muted/15 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Bunk Lubricant Catalog ({catalog.length})
            </span>
            <Link
              href={ROUTES.MANAGER.LUBRICANTS}
              className="text-[11px] text-primary hover:underline font-medium"
            >
              Manage Catalog →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {catalog.map((item) => {
              const defPack =
                item.packOptions.find((p) => p.id === item.defaultPackId) ||
                item.packOptions[0];
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {item.category} • {defPack?.label} • ₹{defPack?.defaultRate}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      title={`Edit ${item.name}`}
                      onClick={() => {
                        setEditingProduct(item);
                        setCatalogDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      title={`Delete ${item.name}`}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Lubricant Readings */}
        {isLoading && entries.length === 0 ? (
          <div className="h-28 bg-muted/30 animate-pulse rounded-lg" />
        ) : recentEntries.length === 0 ? (
          <div className="text-center py-6 border border-dashed rounded-lg text-xs text-muted-foreground">
            No lubricant readings recorded yet for this station.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lubricant &amp; Pack</TableHead>
                  <TableHead>Attendant</TableHead>
                  <TableHead className="text-center">Open / Close</TableHead>
                  <TableHead>Sold Qty</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs">
                      <p className="font-semibold text-foreground">{entry.productName}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {entry.category} • {entry.packLabel}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <p className="font-medium">{entry.attendantName}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {entry.saleDate}
                      </p>
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs">
                      <span className="text-foreground font-medium">{entry.openingQty}</span>
                      {" / "}
                      <span className="text-muted-foreground">{entry.closingQty}</span>
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {formatLubricantEntryQty(entry)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold">
                      {formatCurrency(entry.totalAmount)}
                    </TableCell>
                    <TableCell className="text-center">
                      <LubricantStatusBadge status={entry.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right">
                      {entry.status === "Submitted" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-[11px] px-2"
                          disabled={isMutating}
                          onClick={() => verifyEntry(entry.id, managerName)}
                        >
                          Verify
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" asChild className="h-7 text-[11px] px-2">
                          <Link href={ROUTES.MANAGER.LUBRICANTS}>Details</Link>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <LubricantCatalogFormDialog
        open={catalogDialogOpen}
        onOpenChange={setCatalogDialogOpen}
        editingProduct={editingProduct}
        catalog={catalog}
        suggestions={suggestions}
        isMutating={isMutating}
        onSave={handleSaveCatalogProduct}
      />

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Lubricant from Catalog</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove <strong>{deleteTarget?.name}</strong> from the Bunk Lubricant Catalog?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDeleteProduct}
              disabled={isMutating}
            >
              Delete Lubricant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
