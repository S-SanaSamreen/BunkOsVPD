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
import { AlertCircle, Loader2, UserPlus } from "lucide-react";
import { isValidMobileNumber, MOBILE_VALIDATION_MESSAGE } from "@/lib/validation";
import { CreditCustomer, CreditCustomerFormData, CreditCustomerType } from "@/types/credit";

interface CreditCustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreditCustomerFormData) => Promise<void>;
  isMutating: boolean;
  customer?: CreditCustomer | null;
}

function InnerForm({
  customer,
  onSubmit,
  isMutating,
  onCancel,
}: Omit<CreditCustomerFormDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [name, setName] = React.useState(customer?.customerName || "");
  const [code, setCode] = React.useState(customer?.customerCode || "");
  const [type, setType] = React.useState<CreditCustomerType>(customer?.customerType || "BUSINESS");
  const [contact, setContact] = React.useState(customer?.contactPerson || "");
  const [phone, setPhone] = React.useState(customer?.phone || "");
  const [email, setEmail] = React.useState(customer?.email || "");
  const [limit, setLimit] = React.useState(customer?.creditLimit?.toString() || "");
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedLimit = parseFloat(limit);
    if (!name.trim()) return setFormError("Customer Name is required.");
    if (!code.trim()) return setFormError("Customer Code is required.");
    if (isNaN(parsedLimit) || parsedLimit < 0) return setFormError("Valid Credit Limit is required.");
    if (phone.trim() && !isValidMobileNumber(phone)) return setFormError(MOBILE_VALIDATION_MESSAGE);

    try {
      await onSubmit({
        customerName: name.trim(),
        customerCode: code.trim(),
        customerType: type,
        contactPerson: contact.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        creditLimit: parsedLimit,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save customer.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2 col-span-2">
          <Label htmlFor="cust-name">Customer Name *</Label>
          <Input id="cust-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Acme Corp" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cust-code">Customer Code *</Label>
          <Input id="cust-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. CUST-001" />
        </div>

        <div className="space-y-2">
          <Label>Customer Type *</Label>
          <Select value={type} onValueChange={(v) => setType(v as CreditCustomerType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BUSINESS">Business</SelectItem>
              <SelectItem value="FLEET">Fleet</SelectItem>
              <SelectItem value="INDIVIDUAL">Individual</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cust-limit">Credit Limit (₹) *</Label>
          <Input id="cust-limit" type="number" step="0.01" min="0" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="e.g. 50000" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cust-phone">Phone</Label>
          <Input id="cust-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit number" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cust-email">Email</Label>
          <Input id="cust-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        </div>

        <div className="space-y-2 col-span-2">
          <Label htmlFor="cust-contact">Contact Person</Label>
          <Input id="cust-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Name of point of contact" />
        </div>
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isMutating}>
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating}>
          {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {customer ? "Save Changes" : "Create Customer"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CreditCustomerFormDialog({
  open,
  onOpenChange,
  ...props
}: CreditCustomerFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-blue-500" />
            {props.customer ? "Edit Credit Customer" : "Add Credit Customer"}
          </DialogTitle>
          <DialogDescription>
            {props.customer ? "Update the customer's credit profile." : "Create a new customer profile for credit operations."}
          </DialogDescription>
        </DialogHeader>
        {open && (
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
