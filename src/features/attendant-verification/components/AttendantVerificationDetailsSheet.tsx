import * as React from "react";
import { AttendantVerificationItem } from "@/types/attendant-verification";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface AttendantVerificationDetailsSheetProps {
  item: AttendantVerificationItem | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onVerify: (id: string, notes?: string) => Promise<boolean>;
  onReturn: (id: string, reason: string) => Promise<boolean>;
  isMutating: boolean;
}

export function AttendantVerificationDetailsSheet({
  item,
  isOpen,
  onOpenChange,
  onVerify,
  onReturn,
  isMutating
}: AttendantVerificationDetailsSheetProps) {
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (isOpen) {
      setNotes("");
    }
  }, [isOpen]);

  if (!item) return null;

  const handleVerify = async () => {
    const success = await onVerify(item.id, notes);
    if (success) {
      onOpenChange(false);
    }
  };

  const handleReturn = async () => {
    if (!notes.trim()) {
      alert("A reason must be provided to return an item for correction.");
      return;
    }
    const success = await onReturn(item.id, notes);
    if (success) {
      onOpenChange(false);
    }
  };

  const canAction = item.availableActions.length > 0;

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Review Submission</SheetTitle>
          <SheetDescription>
            Verify or return this submission from {item.attendantName}.
          </SheetDescription>
        </SheetHeader>

        <div className="py-6 space-y-6">
          {item.hasVariance && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-lg flex items-start gap-3 dark:bg-rose-950/50 dark:border-rose-900 dark:text-rose-300">
              <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">Variance Detected</h4>
                <p className="text-sm mt-1">{item.varianceSummary}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Type</p>
                <p className="font-medium">{item.type.replace(/_/g, " ")}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <p className="font-medium">{item.status.replace("_", " ")}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Attendant</p>
                <p className="font-medium">{item.attendantName}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Shift</p>
                <p className="font-medium">{item.shiftId}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Summary</p>
              <p className="font-medium text-sm mt-1 p-3 bg-muted rounded-md">{item.summary}</p>
            </div>

            {item.notes && (
              <div>
                <p className="text-sm text-muted-foreground">Existing Notes</p>
                <p className="font-medium text-sm mt-1 p-3 bg-muted rounded-md italic">{item.notes}</p>
              </div>
            )}
          </div>

          {canAction && (
            <div className="space-y-2 pt-4 border-t">
              <Label htmlFor="notes">Verification Notes / Return Reason</Label>
              <Textarea 
                id="notes" 
                placeholder="Required if returning for correction..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isMutating}
              />
            </div>
          )}
        </div>

        {canAction && (
          <SheetFooter className="flex-col sm:flex-row gap-2 mt-auto">
            <Button 
              variant="outline" 
              className="w-full sm:w-auto text-destructive border-destructive hover:bg-destructive/10"
              onClick={handleReturn}
              disabled={isMutating || !notes.trim()}
            >
              {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Return for Correction
            </Button>
            <Button 
              className="w-full sm:w-auto"
              onClick={handleVerify}
              disabled={isMutating}
            >
              {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Verify Submission
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
