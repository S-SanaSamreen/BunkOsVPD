import * as React from "react";
import { VarianceManagementItem } from "@/types/variance-management";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { FileSearch } from "lucide-react";

interface VarianceManagementTableProps {
  items: VarianceManagementItem[];
  onViewItem: (item: VarianceManagementItem) => void;
}

export function VarianceManagementTable({ items, onViewItem }: VarianceManagementTableProps) {
  if (items.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground border rounded-lg bg-card">
        No variances match the current filters.
      </div>
    );
  }

  const getTypeLabel = (type: string) => {
    return type.replace(/_/g, " ").replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
  };

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Source</TableHead>
            <TableHead>Expected</TableHead>
            <TableHead>Actual</TableHead>
            <TableHead>Variance</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Detected</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id} className="group">
              <TableCell className="font-medium">
                {getTypeLabel(item.sourceType)}
                <div className="text-xs text-muted-foreground font-normal">Ref: {item.sourceReferenceId}</div>
              </TableCell>
              <TableCell>
                {item.expectedValue !== undefined ? `${item.expectedValue} ${item.unit}` : "-"}
              </TableCell>
              <TableCell>
                {item.actualValue !== undefined ? `${item.actualValue} ${item.unit}` : "-"}
              </TableCell>
              <TableCell>
                {item.variance !== undefined ? (
                  <span className={`font-semibold ${item.variance < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {item.variance} {item.unit}
                  </span>
                ) : "-"}
              </TableCell>
              <TableCell>
                <Badge variant={
                  item.severity === "CRITICAL" ? "destructive" :
                  item.severity === "HIGH" ? "destructive" :
                  item.severity === "MEDIUM" ? "warning" : "default"
                }>
                  {item.severity}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={
                  item.status === "RESOLVED" ? "success" :
                  item.status === "DISMISSED" ? "secondary" : 
                  item.status === "UNDER_REVIEW" ? "warning" : "destructive"
                }>
                  {item.status.replace("_", " ")}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span>{format(new Date(item.detectedAt), "MMM dd, yyyy")}</span>
                  <span className="text-xs text-muted-foreground">{format(new Date(item.detectedAt), "HH:mm")}</span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onViewItem(item)}>
                  <FileSearch className="h-4 w-4 mr-2" />
                  Review
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
