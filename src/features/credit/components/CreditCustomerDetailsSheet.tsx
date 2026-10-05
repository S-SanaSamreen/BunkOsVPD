import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CreditCustomer, CreditTransaction, CreditPayment } from "@/types/credit";
import { CreditStatusBadge } from "./CreditStatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditTransactionTable } from "./CreditTransactionTable";
import { CreditPaymentTable } from "./CreditPaymentTable";
import { CreditAgingView } from "./CreditAgingView";
import { Button } from "@/components/ui/button";
import { Edit, Banknote, Ban, CheckCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface CreditCustomerDetailsSheetProps {
  customer: CreditCustomer | null;
  transactions: CreditTransaction[];
  payments: CreditPayment[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (customer: CreditCustomer) => void;
  onPayment: (customer: CreditCustomer) => void;
  onToggleStatus: (id: string, newStatus: CreditCustomer["status"]) => void;
}

export function CreditCustomerDetailsSheet({
  customer,
  transactions,
  payments,
  open,
  onOpenChange,
  onEdit,
  onPayment,
  onToggleStatus,
}: CreditCustomerDetailsSheetProps) {
  if (!customer) return null;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  const customerTransactions = transactions.filter((t) => t.customerId === customer.id);
  const customerPayments = payments.filter((p) => p.customerId === customer.id);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0">
        <div className="p-6 pb-4 border-b border-border bg-muted/20 sticky top-0 z-10 backdrop-blur-md">
          <SheetHeader className="mb-4">
            <div className="flex items-start justify-between">
              <div>
                <SheetTitle className="text-2xl">{customer.customerName}</SheetTitle>
                <SheetDescription className="font-mono mt-1">
                  {customer.customerCode} • {customer.customerType}
                </SheetDescription>
              </div>
              <CreditStatusBadge status={customer.status} className="mt-1" />
            </div>
          </SheetHeader>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Credit Limit</p>
              <p className="font-semibold">{formatCurrency(customer.creditLimit)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Outstanding</p>
              <p className="font-semibold text-rose-600 dark:text-rose-400">
                {formatCurrency(customer.currentOutstanding)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Available</p>
              <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(customer.availableCredit)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => onEdit(customer)}>
              <Edit className="h-4 w-4 mr-2" /> Edit Profile
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              onClick={() => onPayment(customer)}
              disabled={customer.status === "CLOSED"}
            >
              <Banknote className="h-4 w-4 mr-2" /> Record Payment
            </Button>
            
            {customer.status === "ACTIVE" ? (
              <Button 
                variant="outline" 
                size="sm" 
                className="text-rose-600"
                onClick={() => onToggleStatus(customer.id, "SUSPENDED")}
              >
                <Ban className="h-4 w-4 mr-2" /> Suspend
              </Button>
            ) : customer.status === "SUSPENDED" ? (
              <Button 
                variant="outline" 
                size="sm" 
                className="text-emerald-600"
                onClick={() => onToggleStatus(customer.id, "ACTIVE")}
              >
                <CheckCircle className="h-4 w-4 mr-2" /> Reactivate
              </Button>
            ) : null}
          </div>
        </div>

        <div className="p-6">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="transactions">Transactions ({customerTransactions.length})</TabsTrigger>
              <TabsTrigger value="payments">Payments ({customerPayments.length})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-6 mt-0">
              <div>
                <h4 className="text-sm font-semibold mb-3">Contact Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs mb-1">Contact Person</p>
                    <p>{customer.contactPerson || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs mb-1">Phone</p>
                    <p>{customer.phone || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs mb-1">Email</p>
                    <p>{customer.email || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs mb-1">Address</p>
                    <p>{customer.address || "—"}</p>
                    <p>{[customer.city, customer.state, customer.postalCode].filter(Boolean).join(", ")}</p>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="text-sm font-semibold mb-3">Aging Summary</h4>
                <CreditAgingView customer={customer} />
              </div>
            </TabsContent>
            
            <TabsContent value="transactions" className="mt-0">
              <CreditTransactionTable transactions={customerTransactions} customers={[customer]} />
            </TabsContent>
            
            <TabsContent value="payments" className="mt-0">
              <CreditPaymentTable payments={customerPayments} customers={[customer]} />
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
