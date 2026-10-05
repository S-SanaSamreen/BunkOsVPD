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
import { ComplianceDocument, ComplianceSortField, ComplianceSortDirection } from "@/types/compliance";
import { FuelStation } from "@/types/station";
import { ComplianceStatusBadge } from "./ComplianceStatusBadge";
import { ArrowUpDown, ChevronDown, ChevronUp, MoreHorizontal, Eye, Edit, Archive, History } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ComplianceDocumentTableProps {
  documents: ComplianceDocument[];
  stations: FuelStation[];
  sortField: ComplianceSortField;
  sortDirection: ComplianceSortDirection;
  onSort: (field: ComplianceSortField) => void;
  onView: (doc: ComplianceDocument) => void;
  onEdit: (doc: ComplianceDocument) => void;
  onHistory: (doc: ComplianceDocument) => void;
  onArchive: (id: string) => void;
}

export function ComplianceDocumentTable({
  documents,
  stations,
  sortField,
  sortDirection,
  onSort,
  onView,
  onEdit,
  onHistory,
  onArchive,
}: ComplianceDocumentTableProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));

  const renderSortIcon = (field: ComplianceSortField) => {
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
                Document {renderSortIcon("title")}
              </Button>
            </TableHead>
            <TableHead>Station</TableHead>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("documentType")}>
                Type {renderSortIcon("documentType")}
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("issueDate")}>
                Issue Date {renderSortIcon("issueDate")}
              </Button>
            </TableHead>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("expiryDate")}>
                Expiry Date {renderSortIcon("expiryDate")}
              </Button>
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((d) => (
            <TableRow key={d.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => onView(d)}>
              <TableCell className="font-medium">
                <div>{d.title}</div>
                {d.documentNumber && <div className="text-xs text-muted-foreground font-mono">{d.documentNumber}</div>}
              </TableCell>
              <TableCell>{stationMap.get(d.stationId) || d.stationId}</TableCell>
              <TableCell>
                <div className="text-sm">{d.documentType}</div>
                {d.version > 1 && <div className="text-xs text-muted-foreground">v{d.version}</div>}
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(d.issueDate)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(d.expiryDate)}</TableCell>
              <TableCell>
                <ComplianceStatusBadge status={d.status} />
              </TableCell>
              <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-[160px]">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => onView(d)}>
                      <Eye className="mr-2 h-4 w-4" /> View Details
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(d)}>
                      <Edit className="mr-2 h-4 w-4" /> Edit / Renew
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onHistory(d)}>
                      <History className="mr-2 h-4 w-4" /> Version History
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={() => onArchive(d.id)}
                      disabled={d.status === "ARCHIVED"}
                      className="text-rose-600 focus:text-rose-600"
                    >
                      <Archive className="mr-2 h-4 w-4" /> Archive
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          {documents.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                No documents found matching the filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
