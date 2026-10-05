import * as React from "react";
import { AttendantVerificationItem } from "@/types/attendant-verification";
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
import { AlertCircle, FileSearch } from "lucide-react";

interface AttendantVerificationTableProps {
  items: AttendantVerificationItem[];
  onViewItem: (item: AttendantVerificationItem) => void;
}

export function AttendantVerificationTable({ items, onViewItem }: AttendantVerificationTableProps) {
  if (items.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground border rounded-lg bg-card">
        No verification items match the current filters.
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
            <TableHead>Attendant</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Summary</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id} className="group">
              <TableCell className="font-medium">
                {item.attendantName}
                <div className="text-xs text-muted-foreground font-normal">Shift: {item.shiftId}</div>
              </TableCell>
              <TableCell>{getTypeLabel(item.type)}</TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span>{item.summary}</span>
                  {item.hasVariance && (
                    <span className="text-xs text-rose-500 font-medium flex items-center mt-1">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      {item.varianceSummary}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span>{format(new Date(item.submittedAt), "MMM dd, yyyy")}</span>
                  <span className="text-xs text-muted-foreground">{format(new Date(item.submittedAt), "HH:mm")}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={
                  item.status === "VERIFIED" ? "success" :
                  item.status === "RETURNED" ? "destructive" : "warning"
                }>
                  {item.status.replace("_", " ")}
                </Badge>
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
