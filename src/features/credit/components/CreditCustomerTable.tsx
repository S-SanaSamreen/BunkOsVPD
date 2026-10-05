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
import { CreditCustomer, CreditSortField, CreditSortDirection } from "@/types/credit";
import { CreditStatusBadge } from "./CreditStatusBadge";
import { ArrowUpDown, ChevronDown, ChevronUp, MoreHorizontal, Banknote, Edit, Eye } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface CreditCustomerTableProps {
  customers: CreditCustomer[];
  sortField: CreditSortField;
  sortDirection: CreditSortDirection;
  onSort: (field: CreditSortField) => void;
  onView: (customer: CreditCustomer) => void;
  onEdit: (customer: CreditCustomer) => void;
  onPayment: (customer: CreditCustomer) => void;
}

export function CreditCustomerTable({
  customers,
  sortField,
  sortDirection,
  onSort,
  onView,
  onEdit,
  onPayment,
}: CreditCustomerTableProps) {
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  const renderSortIcon = (field: CreditSortField) => {
    if (sortField !== field) return <ArrowUpDown className="ml-2 h-4 w-4 text-muted-foreground/50" />;
    return sortDirection === "asc" ? (
      <ChevronUp className="ml-2 h-4 w-4 text-foreground" />
    ) : (
      <ChevronDown className="ml-2 h-4 w-4 text-foreground" />
    );
  };

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold" onClick={() => onSort("customerName")}>
                Customer {renderSortIcon("customerName")}
              </Button>
            </TableHead>
            <TableHead>Code & Type</TableHead>
            <TableHead className="text-right">
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold ml-auto" onClick={() => onSort("creditLimit")}>
                Credit Limit {renderSortIcon("creditLimit")}
              </Button>
            </TableHead>
            <TableHead className="text-right">
              <Button variant="ghost" className="h-8 p-0 hover:bg-transparent font-semibold ml-auto" onClick={() => onSort("currentOutstanding")}>
                Outstanding {renderSortIcon("currentOutstanding")}
              </Button>
            </TableHead>
            <TableHead className="text-right">Available</TableHead>
            <TableHead className="text-center">Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((c) => (
            <TableRow key={c.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => onView(c)}>
              <TableCell className="font-medium">
                <div>{c.customerName}</div>
                {c.phone && <div className="text-xs text-muted-foreground">{c.phone}</div>}
              </TableCell>
              <TableCell>
                <div className="font-mono text-sm">{c.customerCode}</div>
                <div className="text-xs text-muted-foreground">{c.customerType}</div>
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatCurrency(c.creditLimit)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-medium text-rose-600 dark:text-rose-400">
                {c.currentOutstanding > 0 ? formatCurrency(c.currentOutstanding) : "—"}
              </TableCell>
              <TableCell className="text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrency(c.availableCredit)}
              </TableCell>
              <TableCell className="text-center">
                <CreditStatusBadge status={c.status} />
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
                    <DropdownMenuItem onClick={() => onView(c)}>
                      <Eye className="mr-2 h-4 w-4" /> View Details
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(c)}>
                      <Edit className="mr-2 h-4 w-4" /> Edit Account
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={() => onPayment(c)}
                      disabled={c.status === "CLOSED"}
                    >
                      <Banknote className="mr-2 h-4 w-4" /> Record Payment
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
