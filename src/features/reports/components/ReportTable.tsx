import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReportDataset } from "@/types/reports";

interface ReportTableProps {
  dataset: ReportDataset;
}

export function ReportTable({ dataset }: ReportTableProps) {
  if (!dataset || dataset.rows.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground bg-card rounded-lg border border-border">
        No data available for the selected filters.
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              {dataset.columns.map((col) => (
                <TableHead 
                  key={col.key}
                  className={`font-semibold text-foreground ${col.isNumeric ? 'text-right' : ''}`}
                >
                  {col.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {dataset.rows.map((row, idx) => (
              <TableRow key={row.id || idx} className="hover:bg-muted/50">
                {dataset.columns.map((col) => (
                  <TableCell 
                    key={`${row.id || idx}-${col.key}`}
                    className={`whitespace-nowrap ${col.isNumeric ? 'text-right font-mono' : ''}`}
                  >
                    {col.isNumeric && typeof row[col.key] === 'number'
                      ? row[col.key].toLocaleString('en-IN')
                      : row[col.key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
