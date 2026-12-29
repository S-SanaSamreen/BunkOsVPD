import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AuditLog } from "@/types/audit";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { Badge } from "@/components/ui/badge";
import { Eye } from "lucide-react";
import { MaintenancePriorityBadge as SeverityBadge } from "@/features/maintenance/components/MaintenancePriorityBadge"; 
// Note: Can reuse the priority badge from maintenance since HIGH/MEDIUM/LOW/CRITICAL maps well for severity too

interface AuditLogTableProps {
  records: AuditLog[];
  stations: FuelStation[];
  users: ManagedUser[];
  onView: (doc: AuditLog) => void;
}

export function AuditLogTable({
  records,
  stations,
  users,
  onView,
}: AuditLogTableProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  };

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date/Time</TableHead>
            <TableHead>Station</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Performed By</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((d) => (
            <TableRow key={d.id} className="hover:bg-muted/50">
              <TableCell className="whitespace-nowrap">
                <div className="flex flex-col">
                  <span className="font-medium text-sm text-foreground">
                    {new Date(d.performedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(d.performedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}
                  </span>
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {stationMap.get(d.stationId || "") || d.stationId || "Global"}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="bg-slate-50 dark:bg-slate-900">
                  {d.entityType}
                </Badge>
              </TableCell>
              <TableCell>
                <span className="text-xs font-semibold px-2 py-1 bg-muted rounded-full">
                  {d.action}
                </span>
              </TableCell>
              <TableCell className="max-w-[250px]">
                <div className="truncate" title={d.description}>{d.description}</div>
              </TableCell>
              <TableCell>
                {userMap.get(d.performedBy) || d.performedBy}
              </TableCell>
              <TableCell>
                <SeverityBadge priority={d.severity as any} />
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm" onClick={() => onView(d)}>
                  <Eye className="h-4 w-4 mr-2" /> View
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {records.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                No audit logs found matching the filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
