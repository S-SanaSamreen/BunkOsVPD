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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, Loader2, CheckCircle, XCircle } from "lucide-react";
import { ReconciliationRecord } from "@/types/audit";

interface ReconciliationResolutionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (notes: string) => Promise<void>;
  record: ReconciliationRecord | null;
  mode: "RESOLVE" | "DISMISS";
}

export function ReconciliationResolutionDialog({
  open,
  onOpenChange,
  onSubmit,
  record,
  mode,
}: ReconciliationResolutionDialogProps) {
  const [notes, setNotes] = React.useState("");
  const [isMutating, setIsMutating] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setNotes("");
      setFormError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setFormError("Resolution notes are required.");
      return;
    }
    
    setFormError(null);
    setIsMutating(true);
    
    try {
      await onSubmit(notes);
      onOpenChange(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : `Failed to ${mode.toLowerCase()} record.`);
    } finally {
      setIsMutating(false);
    }
  };

  if (!record) return null;

  const isResolve = mode === "RESOLVE";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isResolve ? "Resolve Variance" : "Dismiss Variance"}</DialogTitle>
          <DialogDescription>
            {isResolve 
              ? "Provide notes explaining how this variance was resolved. This action will log a resolution audit event."
              : "Provide a reason for dismissing this variance. It will be marked as dismissed and logged in the audit trail."}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="bg-muted/50 p-3 rounded-lg border border-border text-sm mb-4">
            <span className="font-semibold block">{record.reconciliationType.replace(/_/g, " ")}</span>
            <div className="flex gap-2 text-muted-foreground mt-1">
              <span>Variance: </span>
              <span className={`font-mono font-medium ${record.variance && record.variance < 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                {record.variance !== undefined ? `${record.variance > 0 ? '+' : ''}${record.variance} ${record.unit || ''}` : "N/A"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="resolutionNotes">
              {isResolve ? "Resolution Notes" : "Dismissal Reason"} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="resolutionNotes"
              placeholder={isResolve ? "e.g., Dip error corrected, maintenance dispatched..." : "e.g., False positive, test transaction..."}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="resize-none"
              rows={4}
            />
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isMutating}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isMutating} 
              className={isResolve ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-destructive hover:bg-destructive/90 text-white"}
            >
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {!isMutating && isResolve && <CheckCircle className="h-4 w-4 mr-2" />}
              {!isMutating && !isResolve && <XCircle className="h-4 w-4 mr-2" />}
              {isResolve ? "Mark as Resolved" : "Dismiss Variance"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
