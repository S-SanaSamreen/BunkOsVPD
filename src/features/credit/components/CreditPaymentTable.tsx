import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreditPayment, CreditCustomer } from "@/types/credit";
import { Badge } from "@/components/ui/badge";

interface CreditPaymentTableProps {
  payments: CreditPayment[];
  customers: CreditCustomer[];
}

export function CreditPaymentTable({ payments, customers }: CreditPaymentTableProps) {
  const customerMap = new Map(customers.map((c) => [c.id, c.customerName]));

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  const formatDate = (iso: string) => {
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
            <TableHead>Date</TableHead>
            <TableHead>Payment #</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Method</TableHead>
            <TableHead>Reference</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="whitespace-nowrap">{formatDate(p.paymentDate)}</TableCell>
              <TableCell className="font-mono text-xs">{p.paymentNumber}</TableCell>
              <TableCell className="font-medium">{customerMap.get(p.customerId) || p.customerId}</TableCell>
              <TableCell>
                <Badge variant="secondary">{p.paymentMethod}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{p.referenceNumber || "—"}</TableCell>
              <TableCell className="text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(p.amount)}
              </TableCell>
            </TableRow>
          ))}
          {payments.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground h-24">
                No payments found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
