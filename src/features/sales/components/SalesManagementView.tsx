"use client";

import * as React from "react";
import { Plus, SearchX, AlertCircle, RefreshCw, Scale } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PaymentReconciliation,
  SalesFormData,
} from "@/types/sales";
import { UserRole } from "@/types/common";
import { useSales } from "../hooks/useSales";
import { SalesSummaryCards } from "./SalesSummaryCards";
import { SalesToolbar } from "./SalesToolbar";
import { SalesTable } from "./SalesTable";
import { SalesMobileCardList } from "./SalesMobileCardList";
import { SalesFormDialog } from "./SalesFormDialog";
import { SalesDetailsSheet } from "./SalesDetailsSheet";
import { ReconciliationDialog } from "./ReconciliationDialog";

interface SalesManagementViewProps {
  forcedRole?: UserRole;
}

export function SalesManagementView({ forcedRole }: SalesManagementViewProps) {
  const {
    sales,
    reconciliations,
    stations,
    shifts,
    allShifts,
    stationMap,
    shiftMap,
    userMap,
    summary,
    isLoading,
    isMutating,
    error,
    searchQuery,
    setSearchQuery,
    stationFilter,
    setStationFilter,
    shiftFilter,
    setShiftFilter,
    statusFilter,
    setStatusFilter,
    fuelTypeFilter,
    setFuelTypeFilter,
    dateFilter,
    setDateFilter,
    sortField,
    sortDirection,
    handleSort,
    refetch,
    saveSalesAndPayment,
    reconcileShift,
    returnReconciliation,
    role: detectedRole,
  } = useSales();

  const role: UserRole | null = forcedRole || detectedRole;

  // Dialog & Sheet States
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingReconciliation, setEditingReconciliation] = React.useState<PaymentReconciliation | null>(null);
  const [viewingReconciliation, setViewingReconciliation] = React.useState<PaymentReconciliation | null>(null);
  const [reconcileModalRec, setReconcileModalRec] = React.useState<PaymentReconciliation | null>(null);

  // Handlers
  const handleOpenAddForm = () => {
    setEditingReconciliation(null);
    setFormOpen(true);
  };

  const handleEditSales = (rec: PaymentReconciliation) => {
    setEditingReconciliation(rec);
    setFormOpen(true);
  };

  const handleViewDetails = (rec: PaymentReconciliation) => {
    setViewingReconciliation(rec);
  };

  const handleOpenReconciliation = (rec: PaymentReconciliation) => {
    setReconcileModalRec(rec);
  };

  const handleSaveForm = async (data: SalesFormData) => {
    await saveSalesAndPayment(data);
  };

  const handleReconcileShift = async (shiftId: string, notes?: string, reconciliationId?: string) => {
    await reconcileShift(shiftId, notes, reconciliationId);
  };

  const handleReturnReconciliation = async (shiftId: string, reason: string, reconciliationId?: string) => {
    await returnReconciliation(shiftId, reason, reconciliationId);
  };

  const isAttendant = role === "PUMP_OPERATOR";
  const isManager = role === "STATION_MANAGER";

  const pageTitle = isAttendant
    ? "My Shift Sales & Collections"
    : isManager
    ? "Shift Sales & Payment Reconciliation"
    : "Sales & Financial Reconciliation Logs";

  const pageDescription = isAttendant
    ? "Record and submit payment collections (Cash, UPI, Card) for your active shift."
    : isManager
    ? "Review shift sales against recorded collections, verify tender breakdowns, and resolve discrepancies."
    : "Organization-wide oversight of shift fuel sales, tender reconciliation status, and variance tracking.";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={refetch}
              disabled={isLoading || isMutating}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>

            <Button
              onClick={handleOpenAddForm}
              size="sm"
              className="gap-1.5 text-xs bg-primary hover:bg-primary/90 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Record Collection
            </Button>
          </div>
        }
      />

      {/* Summary Metric Cards */}
      <SalesSummaryCards summary={summary} isLoading={isLoading} role={role} />

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load sales and reconciliation data</AlertTitle>
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={refetch} className="ml-4 h-7 text-xs">
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Toolbar Filters */}
      <SalesToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        categoryFilter={fuelTypeFilter}
        onCategoryFilterChange={setFuelTypeFilter}
        stationFilter={stationFilter}
        onStationFilterChange={setStationFilter}
        shiftFilter={shiftFilter}
        onShiftFilterChange={setShiftFilter}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        stations={stations}
        shifts={shifts}
        onRefresh={refetch}
        onRecordCollection={handleOpenAddForm}
        isRefreshing={isLoading}
        role={role}
      />

      {/* Main Content Area */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : reconciliations.length === 0 ? (
        <div className="rounded-lg border bg-card p-6">
          {searchQuery ||
          stationFilter !== "ALL" ||
          shiftFilter !== "ALL" ||
          statusFilter !== "ALL" ||
          fuelTypeFilter !== "ALL" ||
          dateFilter ? (
            <EmptyState
              icon={SearchX}
              title="No reconciliation records match filters"
              description="Try adjusting or clearing your search queries and filter options."
              actionLabel="Clear All Filters"
              onAction={() => {
                setSearchQuery("");
                setStationFilter("ALL");
                setShiftFilter("ALL");
                setStatusFilter("ALL");
                setFuelTypeFilter("ALL");
                setDateFilter("");
              }}
            />
          ) : (
            <EmptyState
              icon={Scale}
              title="No sales or reconciliation records found"
              description={
                isAttendant
                  ? "Record payment collections for your active shift to begin reconciliation."
                  : "Shift reconciliations will appear here once recorded by attendants."
              }
              actionLabel="Record Collections"
              onAction={handleOpenAddForm}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <SalesTable
              reconciliations={reconciliations}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              stationMap={stationMap}
              shiftMap={shiftMap}
              userMap={userMap}
              onViewDetails={handleViewDetails}
              onOpenReconciliation={handleOpenReconciliation}
              onEditSales={handleEditSales}
              userRole={role || undefined}
            />
          </div>

          {/* Mobile Card List */}
          <SalesMobileCardList
            reconciliations={reconciliations}
            stationMap={stationMap}
            shiftMap={shiftMap}
            userMap={userMap}
            onViewDetails={handleViewDetails}
            onOpenReconciliation={handleOpenReconciliation}
            onEditSales={handleEditSales}
            userRole={role || undefined}
          />
        </div>
      )}

      {/* Record Collections Dialog */}
      <SalesFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        stations={stations}
        shifts={allShifts}
        editingReconciliation={editingReconciliation}
        onSave={handleSaveForm}
      />

      {/* Slide-over Details Sheet */}
      <SalesDetailsSheet
        open={!!viewingReconciliation}
        onOpenChange={(open) => {
          if (!open) setViewingReconciliation(null);
        }}
        reconciliation={viewingReconciliation}
        shiftSales={sales}
        stationMap={stationMap}
        shiftMap={shiftMap}
        userMap={userMap}
        onOpenReconciliation={handleOpenReconciliation}
        onEditSales={handleEditSales}
        userRole={role || undefined}
      />

      {/* Manager Reconciliation Review Dialog */}
      <ReconciliationDialog
        open={!!reconcileModalRec}
        onOpenChange={(open) => {
          if (!open) setReconcileModalRec(null);
        }}
        reconciliation={reconcileModalRec}
        stationMap={stationMap}
        shiftMap={shiftMap}
        userMap={userMap}
        onReconcile={handleReconcileShift}
        onReturn={handleReturnReconciliation}
      />
    </div>
  );
}
