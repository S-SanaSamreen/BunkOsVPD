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
import { AlertCircle, Loader2 } from "lucide-react";
import { ReconciliationRecord } from "@/types/audit";

interface ReconciliationReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => Promise<void>;
  record: ReconciliationRecord | null;
}

export function ReconciliationReviewDialog({
  open,
  onOpenChange,
  onSubmit,
  record,
}: ReconciliationReviewDialogProps) {
  const [isMutating, setIsMutating] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setFormError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsMutating(true);
    
    try {
      await onSubmit();
      onOpenChange(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to move to review status.");
    } finally {
      setIsMutating(false);
    }
  };

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Mark Under Review</DialogTitle>
          <DialogDescription>
            Acknowledge this variance and mark it as under review. This lets others know someone is looking into the discrepancy.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="bg-muted/50 p-3 rounded-lg border border-border text-sm">
            <span className="font-semibold block">{record.reconciliationType.replace(/_/g, " ")}</span>
            <div className="flex gap-2 text-muted-foreground mt-1">
              <span>Variance: </span>
              <span className={`font-mono font-medium ${record.variance && record.variance < 0 ? 'text-rose-600' : 'text-blue-600'}`}>
                {record.variance !== undefined ? `${record.variance > 0 ? '+' : ''}${record.variance} ${record.unit || ''}` : "N/A"}
              </span>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isMutating}>
              Cancel
            </Button>
            <Button type="submit" disabled={isMutating} className="bg-amber-600 hover:bg-amber-700">
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Start Review
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
