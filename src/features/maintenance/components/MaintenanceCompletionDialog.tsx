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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";
import { MaintenanceRecord } from "@/types/maintenance";

interface MaintenanceCompletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (notes: string) => Promise<void>;
  record: MaintenanceRecord | null;
}

export function MaintenanceCompletionDialog({
  open,
  onOpenChange,
  onSubmit,
  record,
}: MaintenanceCompletionDialogProps) {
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
    setFormError(null);

    if (!notes.trim()) return setFormError("Completion notes are required.");

    setIsMutating(true);
    try {
      await onSubmit(notes.trim());
      onOpenChange(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to complete work.");
    } finally {
      setIsMutating(false);
    }
  };

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Complete Work</DialogTitle>
          <DialogDescription>
            Mark this issue as completed. Provide details about the resolution.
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
            <span className="font-semibold">{record.title}</span>
            <p className="text-muted-foreground mt-1 line-clamp-1">{record.description}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comp-notes">Completion Notes *</Label>
            <Textarea 
              id="comp-notes" 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)} 
              placeholder="What was done to resolve the issue? Any parts replaced?"
              className="min-h-[100px]"
            />
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isMutating}>
              Cancel
            </Button>
            <Button type="submit" disabled={isMutating}>
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Mark Completed
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
