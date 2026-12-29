import { MetricsSkeleton, TableSkeleton } from "@/components/ui/loading-patterns";
import * as React from "react";
import { useReports } from "../hooks/useReports";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportSummaryCards } from "./ReportSummaryCards";
import { ReportTable } from "./ReportTable";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle2, Download } from "lucide-react";

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function ReportsManagementView() {
  const {
    category,
    setCategory,
    filter,
    handleFilter,
    resetFilters,
    dataset,
    loading,
    error,
    stations,
    isDealer,
    refresh,
  } = useReports();

  const [hasGenerated, setHasGenerated] = React.useState(false);

  const handleCategoryChange = React.useCallback(
    (nextCategory: typeof category) => {
      setHasGenerated(false);
      setCategory(nextCategory);
    },
    [setCategory]
  );

  const handleFilterChange = React.useCallback(
    (nextFilter: Parameters<typeof handleFilter>[0]) => {
      setHasGenerated(false);
      handleFilter(nextFilter);
    },
    [handleFilter]
  );

  const handleGenerate = React.useCallback(() => {
    setHasGenerated(true);
    refresh();
  }, [refresh]);

  const handleReset = React.useCallback(() => {
    setHasGenerated(false);
    resetFilters();
  }, [resetFilters]);

  const handleExportCsv = React.useCallback(() => {
    if (!hasGenerated || !dataset || dataset.rows.length === 0) return;

    const header = dataset.columns.map((c) => escapeCsvCell(c.label)).join(",");
    const lines = dataset.rows.map((row) =>
      dataset.columns.map((c) => escapeCsvCell(row[c.key])).join(",")
    );
    const csv = [header, ...lines].join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `bunkos-${category.toLowerCase()}-report-${dateTag}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [hasGenerated, dataset, category]);

  return (
    <div className="space-y-6">
      <ReportFilterBar
        category={category}
        onCategoryChange={handleCategoryChange}
        filter={filter}
        onFilterChange={handleFilterChange}
        stations={stations}
        isDealer={isDealer}
        isLoading={loading}
        onApply={handleGenerate}
        onReset={handleReset}
      />

      {hasGenerated && !loading && !error && dataset && dataset.rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              <strong>{category.replace(/_/g, " ")}</strong> report generated ({dataset.rows.length} rows ready).
            </span>
          </div>
          <Button size="sm" onClick={handleExportCsv} className="gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white">
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </Button>
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error Loading Report</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && !dataset ? (
          <>
          <MetricsSkeleton />
          <TableSkeleton />
        </>
        ) : !dataset ? null : (
        <div className="space-y-6">
          <ReportSummaryCards metrics={dataset.metrics} />
          <ReportTable dataset={dataset} />
        </div>
      )}
    </div>
  );
}
