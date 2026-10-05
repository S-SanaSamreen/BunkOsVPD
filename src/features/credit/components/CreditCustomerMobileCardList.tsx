import * as React from "react";
import { CreditCustomer } from "@/types/credit";
import { CreditStatusBadge } from "./CreditStatusBadge";
import { Button } from "@/components/ui/button";
import { Eye, Edit, Banknote } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface CreditCustomerMobileCardListProps {
  customers: CreditCustomer[];
  onView: (customer: CreditCustomer) => void;
  onEdit: (customer: CreditCustomer) => void;
  onPayment: (customer: CreditCustomer) => void;
}

export function CreditCustomerMobileCardList({
  customers,
  onView,
  onEdit,
  onPayment,
}: CreditCustomerMobileCardListProps) {
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="space-y-4">
      {customers.map((c) => (
        <div key={c.id} className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="p-4" onClick={() => onView(c)}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-lg">{c.customerName}</h3>
                <p className="text-sm text-muted-foreground font-mono">{c.customerCode} • {c.customerType}</p>
              </div>
              <CreditStatusBadge status={c.status} />
            </div>
            
            <div className="grid grid-cols-2 gap-y-3 mt-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Credit Limit</p>
                <p className="font-medium">{formatCurrency(c.creditLimit)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Outstanding</p>
                <p className="font-medium text-rose-600 dark:text-rose-400">
                  {formatCurrency(c.currentOutstanding)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Available</p>
                <p className="font-medium text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(c.availableCredit)}
                </p>
              </div>
            </div>
          </div>
          
          <Separator />
          
          <div className="p-2 bg-muted/20 flex gap-2">
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => onView(c)}>
              <Eye className="h-4 w-4 mr-2" /> View
            </Button>
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => onEdit(c)}>
              <Edit className="h-4 w-4 mr-2" /> Edit
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              className="flex-1" 
              onClick={() => onPayment(c)}
              disabled={c.status === "CLOSED"}
            >
              <Banknote className="h-4 w-4 mr-2" /> Pay
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
