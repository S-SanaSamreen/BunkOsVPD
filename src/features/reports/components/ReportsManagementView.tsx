import * as React from "react";
import { useReports } from "../hooks/useReports";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportSummaryCards } from "./ReportSummaryCards";
import { ReportTable } from "./ReportTable";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";

export function ReportsManagementView() {
  const {
    category,
    setCategory,
    filter,
    handleFilter,
    dataset,
    loading,
    error,
    stations,
    isDealer,
    refresh
  } = useReports();

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Report</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <ReportFilterBar
        category={category}
        onCategoryChange={setCategory}
        filter={filter}
        onFilterChange={handleFilter}
        stations={stations}
        isDealer={isDealer}
        onApply={refresh}
      />
      
      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          <div className="h-64 bg-muted/50 animate-pulse rounded-xl mt-4" />
        </div>
      ) : dataset ? (
        <div className="space-y-6">
          <ReportSummaryCards metrics={dataset.metrics} />
          <ReportTable dataset={dataset} />
        </div>
      ) : null}
    </div>
  );
}
