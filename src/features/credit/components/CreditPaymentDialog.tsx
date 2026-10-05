import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2, Banknote } from "lucide-react";
import { CreditCustomer, CreditPaymentFormData } from "@/types/credit";
import { PaymentMethod } from "@/types/sales";

interface CreditPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreditPaymentFormData) => Promise<void>;
  isMutating: boolean;
  customer?: CreditCustomer | null;
}

function InnerForm({
  customer,
  onSubmit,
  isMutating,
  onCancel,
}: Omit<CreditPaymentDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [amount, setAmount] = React.useState("");
  const [method, setMethod] = React.useState<PaymentMethod>("UPI");
  const [reference, setReference] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  if (!customer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return setFormError("Valid positive amount is required.");

    try {
      await onSubmit({
        customerId: customer.id,
        paymentDate: new Date(date).toISOString(),
        amount: parsedAmount,
        paymentMethod: method,
        referenceNumber: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to record payment.");
    }
  };

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(val);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="bg-muted/50 p-3 rounded-lg border border-border flex justify-between items-center text-sm">
        <span className="text-muted-foreground">Current Outstanding</span>
        <span className="font-semibold text-rose-600 dark:text-rose-400">
          {formatCurrency(customer.currentOutstanding)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2 col-span-2">
          <Label htmlFor="pay-amount">Payment Amount (₹) *</Label>
          <Input id="pay-amount" type="number" step="0.01" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </div>

        <div className="space-y-2">
          <Label>Payment Method *</Label>
          <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CASH">Cash</SelectItem>
              <SelectItem value="UPI">UPI</SelectItem>
              <SelectItem value="CARD">Card</SelectItem>
              <SelectItem value="OTHER">Bank/Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pay-date">Payment Date *</Label>
          <Input id="pay-date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="space-y-2 col-span-2">
          <Label htmlFor="pay-ref">Reference Number (Optional)</Label>
          <Input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="UTR / Cheque / Txn ID" />
        </div>

        <div className="space-y-2 col-span-2">
          <Label htmlFor="pay-notes">Notes</Label>
          <Input id="pay-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional notes..." />
        </div>
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isMutating}>
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating}>
          {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Record Payment
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CreditPaymentDialog({
  open,
  onOpenChange,
  ...props
}: CreditPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-emerald-500" />
            Record Payment
          </DialogTitle>
          <DialogDescription>
            Record a payment received from <span className="font-semibold">{props.customer?.customerName}</span>.
          </DialogDescription>
        </DialogHeader>
        {open && props.customer && (
          <InnerForm
            {...props}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (data) => {
              await props.onSubmit(data);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
