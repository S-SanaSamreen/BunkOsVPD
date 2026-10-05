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
import { MaintenanceRecord, MaintenanceSortField, MaintenanceSortDirection } from "@/types/maintenance";
import { FuelStation } from "@/types/station";
import { ManagedUser } from "@/types/user";
import { MaintenanceStatusBadge } from "./MaintenanceStatusBadge";
import { MaintenancePriorityBadge } from "./MaintenancePriorityBadge";
import { ArrowUpDown, ChevronDown, ChevronUp, MoreHorizontal, Eye, UserPlus, Play, CheckCircle, ShieldCheck, CheckSquare, CornerUpLeft } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface MaintenanceTableProps {
  records: MaintenanceRecord[];
  stations: FuelStation[];
  users: ManagedUser[];
  sortField: MaintenanceSortField;
  sortDirection: MaintenanceSortDirection;
  onSort: (field: MaintenanceSortField) => void;
  onView: (doc: MaintenanceRecord) => void;
  onAssign: (doc: MaintenanceRecord) => void;
  onStart: (doc: MaintenanceRecord) => void;
  onComplete: (doc: MaintenanceRecord) => void;
  onVerify: (doc: MaintenanceRecord) => void;
  onReturn: (doc: MaintenanceRecord) => void;
  onClose: (doc: MaintenanceRecord) => void;
  isDealer: boolean;
}

export function MaintenanceTable({
  records,
  stations,
  users,
  sortField,
  sortDirection,
  onSort,
  onView,
  onAssign,
  onStart,
  onComplete,
  onVerify,
  onReturn,
  onClose,
  isDealer,
}: MaintenanceTableProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const renderSortIcon = (field: MaintenanceSortField) => {
    if (sortField !== field) return <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground/50" />;
    return sortDirection === "asc" ? (
      <ChevronUp className="ml-2 h-4 w-4 text-foreground" />
    ) : (
      <ChevronDown className="ml-2 h-4 w-4 text-foreground" />
    );
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(new Date(iso));
  };

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("title")}>
                Issue {renderSortIcon("title")}
              </Button>
            </TableHead>
            <TableHead>Station & Asset</TableHead>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("priority")}>
                Priority {renderSortIcon("priority")}
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("status")}>
                Status {renderSortIcon("status")}
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("reportedAt")}>
                Reported {renderSortIcon("reportedAt")}
              </Button>
            </TableHead>
            <TableHead>Assigned To</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((d) => (
            <TableRow key={d.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => onView(d)}>
              <TableCell className="font-medium max-w-[200px]">
                <div className="truncate">{d.title}</div>
              </TableCell>
              <TableCell>
                <div className="text-sm">{stationMap.get(d.stationId) || d.stationId}</div>
                <div className="text-xs text-muted-foreground flex gap-1 items-center">
                  <span className="font-medium">{d.assetType}</span>
                  {d.assetName && <span>• {d.assetName}</span>}
                </div>
              </TableCell>
              <TableCell>
                <MaintenancePriorityBadge priority={d.priority} />
              </TableCell>
              <TableCell>
                <MaintenanceStatusBadge status={d.status} />
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <div className="text-sm">{formatDate(d.reportedAt)}</div>
                <div className="text-xs text-muted-foreground">{userMap.get(d.reportedBy) || d.reportedBy}</div>
              </TableCell>
              <TableCell>
                {d.assignedTo ? (
                  <div className="text-sm">{userMap.get(d.assignedTo) || d.assignedTo}</div>
                ) : (
                  <span className="text-xs text-muted-foreground italic">Unassigned</span>
                )}
              </TableCell>
              <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-[180px]">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => onView(d)}>
                      <Eye className="mr-2 h-4 w-4" /> View Details
                    </DropdownMenuItem>
                    
                    <DropdownMenuSeparator />

                    {d.status === "REPORTED" && (
                      <DropdownMenuItem onClick={() => onAssign(d)}>
                        <UserPlus className="mr-2 h-4 w-4 text-amber-600" /> Assign Work
                      </DropdownMenuItem>
                    )}

                    {d.status === "ASSIGNED" && (
                      <DropdownMenuItem onClick={() => onStart(d)}>
                        <Play className="mr-2 h-4 w-4 text-blue-600" /> Start Work
                      </DropdownMenuItem>
                    )}

                    {d.status === "IN_PROGRESS" && (
                      <DropdownMenuItem onClick={() => onComplete(d)}>
                        <CheckCircle className="mr-2 h-4 w-4 text-indigo-600" /> Mark Completed
                      </DropdownMenuItem>
                    )}

                    {d.status === "COMPLETED" && (
                      <>
                        <DropdownMenuItem onClick={() => onVerify(d)}>
                          <ShieldCheck className="mr-2 h-4 w-4 text-emerald-600" /> Verify Work
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onReturn(d)}>
                          <CornerUpLeft className="mr-2 h-4 w-4 text-rose-600" /> Return to In-Progress
                        </DropdownMenuItem>
                      </>
                    )}

                    {d.status === "VERIFIED" && isDealer && (
                      <DropdownMenuItem onClick={() => onClose(d)}>
                        <CheckSquare className="mr-2 h-4 w-4 text-slate-600" /> Close Issue
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          {records.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                No maintenance records found matching the filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
