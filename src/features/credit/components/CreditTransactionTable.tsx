import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreditTransaction, CreditCustomer } from "@/types/credit";
import { Badge } from "@/components/ui/badge";

interface CreditTransactionTableProps {
  transactions: CreditTransaction[];
  customers: CreditCustomer[];
}

export function CreditTransactionTable({ transactions, customers }: CreditTransactionTableProps) {
  const customerMap = new Map(customers.map((c) => [c.id, c.customerName]));

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Math.abs(val));

  const formatDate = (iso: string) => {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  };

  const getTxnTypeBadge = (type: CreditTransaction["transactionType"]) => {
    switch (type) {
      case "CREDIT_SALE":
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Sale</Badge>;
      case "PAYMENT":
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Payment</Badge>;
      case "ADJUSTMENT":
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Adjust</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Txn ID</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="whitespace-nowrap">{formatDate(t.transactionDate)}</TableCell>
              <TableCell className="font-mono text-xs">{t.transactionNumber}</TableCell>
              <TableCell className="font-medium">{customerMap.get(t.customerId) || t.customerId}</TableCell>
              <TableCell>{getTxnTypeBadge(t.transactionType)}</TableCell>
              <TableCell className="text-muted-foreground">{t.description}</TableCell>
              <TableCell className={`text-right tabular-nums font-semibold ${t.amount < 0 ? "text-emerald-600" : "text-rose-600"}`}>
                {t.amount < 0 ? "-" : "+"}{formatCurrency(t.amount)}
              </TableCell>
            </TableRow>
          ))}
          {transactions.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground h-24">
                No transactions found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
