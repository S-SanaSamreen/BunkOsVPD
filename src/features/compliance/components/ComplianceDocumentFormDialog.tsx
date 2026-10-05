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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2, FileCheck2, UploadCloud } from "lucide-react";
import { ComplianceDocument, ComplianceDocumentFormData, ComplianceDocumentType } from "@/types/compliance";
import { FuelStation } from "@/types/station";

interface ComplianceDocumentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ComplianceDocumentFormData, isRenewal: boolean) => Promise<void>;
  isMutating: boolean;
  document?: ComplianceDocument | null;
  stations: FuelStation[];
  isDealer: boolean;
}

function InnerForm({
  document,
  stations,
  isDealer,
  onSubmit,
  isMutating,
  onCancel,
}: Omit<ComplianceDocumentFormDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [stationId, setStationId] = React.useState(document?.stationId || (stations.length === 1 ? stations[0].id : ""));
  const [documentType, setDocumentType] = React.useState<ComplianceDocumentType>(document?.documentType || "LICENSE");
  const [title, setTitle] = React.useState(document?.title || "");
  const [documentNumber, setDocumentNumber] = React.useState(document?.documentNumber || "");
  const [description, setDescription] = React.useState(document?.description || "");
  const [issuingAuthority, setIssuingAuthority] = React.useState(document?.issuingAuthority || "");
  
  // Format dates for input[type="date"]
  const formatDateForInput = (iso?: string) => iso ? new Date(iso).toISOString().split('T')[0] : "";
  const [issueDate, setIssueDate] = React.useState(formatDateForInput(document?.issueDate));
  const [expiryDate, setExpiryDate] = React.useState(formatDateForInput(document?.expiryDate));
  
  // A toggle for whether we are renewing an existing document (creating a new version)
  const [isRenewal, setIsRenewal] = React.useState(false);
  
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!stationId) return setFormError("Station is required.");
    if (!title.trim()) return setFormError("Document title is required.");
    if (issueDate && expiryDate && new Date(expiryDate) < new Date(issueDate)) {
      return setFormError("Expiry date cannot be before issue date.");
    }

    try {
      await onSubmit({
        stationId,
        documentType,
        title: title.trim(),
        documentNumber: documentNumber.trim() || undefined,
        description: description.trim() || undefined,
        issuingAuthority: issuingAuthority.trim() || undefined,
        issueDate: issueDate ? new Date(issueDate).toISOString() : undefined,
        expiryDate: expiryDate ? new Date(expiryDate).toISOString() : undefined,
        attachmentName: document?.attachmentName || `attachment_${Date.now()}.pdf`, // mock file
      }, isRenewal);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save document.");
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

      {document && (
        <div className="bg-muted/50 p-3 rounded-lg flex items-center justify-between border border-border">
          <div className="text-sm">
            <span className="font-medium text-foreground">Action:</span>
            <span className="text-muted-foreground ml-2">
              {isRenewal ? "Create new version (Renew)" : "Update current version metadata"}
            </span>
          </div>
          <Button
            type="button"
            variant={isRenewal ? "default" : "outline"}
            size="sm"
            onClick={() => setIsRenewal(!isRenewal)}
          >
            {isRenewal ? "Renewing" : "Toggle Renew"}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {isDealer && (
          <div className="space-y-2 col-span-2">
            <Label>Station *</Label>
            <Select value={stationId} onValueChange={setStationId} disabled={!!document}>
              <SelectTrigger>
                <SelectValue placeholder="Select a station" />
              </SelectTrigger>
              <SelectContent>
                {stations.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-2 col-span-2 sm:col-span-1">
          <Label>Document Type *</Label>
          <Select value={documentType} onValueChange={(v) => setDocumentType(v as ComplianceDocumentType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LICENSE">License</SelectItem>
              <SelectItem value="CERTIFICATE">Certificate</SelectItem>
              <SelectItem value="INSURANCE">Insurance</SelectItem>
              <SelectItem value="INSPECTION">Inspection</SelectItem>
              <SelectItem value="PERMIT">Permit</SelectItem>
              <SelectItem value="SAFETY_DOCUMENT">Safety</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 col-span-2 sm:col-span-1">
          <Label htmlFor="doc-number">Document / Reference Number</Label>
          <Input id="doc-number" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="e.g. PESO-123" />
        </div>

        <div className="space-y-2 col-span-2">
          <Label htmlFor="doc-title">Document Title *</Label>
          <Input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Annual Calibration Certificate" />
        </div>
        
        <div className="space-y-2 col-span-2">
          <Label htmlFor="doc-auth">Issuing Authority</Label>
          <Input id="doc-auth" value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} placeholder="e.g. Legal Metrology Dept" />
        </div>

        <div className="space-y-2 col-span-2 sm:col-span-1">
          <Label htmlFor="issue-date">Issue Date</Label>
          <Input id="issue-date" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </div>

        <div className="space-y-2 col-span-2 sm:col-span-1">
          <Label htmlFor="expiry-date">Expiry Date</Label>
          <Input id="expiry-date" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
        </div>

        <div className="space-y-2 col-span-2">
          <Label htmlFor="doc-desc">Description</Label>
          <Textarea id="doc-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Any specific notes or conditions..." />
        </div>

        <div className="space-y-2 col-span-2">
          <Label>Attachment</Label>
          <div className="border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center justify-center text-center cursor-not-allowed bg-muted/20">
            <UploadCloud className="h-8 w-8 text-muted-foreground mb-2" />
            <p className="text-sm font-medium">Click to upload or drag and drop</p>
            <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG (Max 10MB)</p>
            <p className="text-xs text-amber-500 mt-2 font-mono italic">Note: File upload is mocked for this phase</p>
          </div>
        </div>
      </div>

      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isMutating}>
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating}>
          {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {document ? (isRenewal ? "Renew Document" : "Save Changes") : "Add Document"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ComplianceDocumentFormDialog({
  open,
  onOpenChange,
  ...props
}: ComplianceDocumentFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-emerald-500" />
            {props.document ? "Edit / Renew Document" : "Add Compliance Document"}
          </DialogTitle>
          <DialogDescription>
            {props.document ? "Update details or create a renewed version." : "Upload a new regulatory or operational document."}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <InnerForm
            {...props}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (data, isRenewal) => {
              await props.onSubmit(data, isRenewal);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
