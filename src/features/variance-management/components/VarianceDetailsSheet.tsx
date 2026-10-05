import * as React from "react";
import { VarianceManagementItem } from "@/types/variance-management";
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

interface VarianceDetailsSheetProps {
  item: VarianceManagementItem | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onStartReview: (id: string) => Promise<boolean>;
  onResolve: (id: string, notes: string) => Promise<boolean>;
  onDismiss: (id: string, reason: string) => Promise<boolean>;
  isMutating: boolean;
}

export function VarianceDetailsSheet({
  item,
  isOpen,
  onOpenChange,
  onStartReview,
  onResolve,
  onDismiss,
  isMutating
}: VarianceDetailsSheetProps) {
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (isOpen) {
      setNotes("");
    }
  }, [isOpen]);

  if (!item) return null;

  const handleStartReview = async () => {
    await onStartReview(item.id);
  };

  const handleResolve = async () => {
    if (!notes.trim()) {
      alert("Resolution notes are required.");
      return;
    }
    const success = await onResolve(item.id, notes);
    if (success) {
      onOpenChange(false);
    }
  };

  const handleDismiss = async () => {
    if (!notes.trim()) {
      alert("A reason must be provided to dismiss a variance.");
      return;
    }
    const success = await onDismiss(item.id, notes);
    if (success) {
      onOpenChange(false);
    }
  };

  const isResolvedOrDismissed = item.status === "RESOLVED" || item.status === "DISMISSED";
  const isReviewing = item.status === "UNDER_REVIEW";
  const isOpenStatus = item.status === "OPEN";

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Variance Details</SheetTitle>
          <SheetDescription>
            Investigate and resolve operational variances.
          </SheetDescription>
        </SheetHeader>

        <div className="py-6 space-y-6">
          <div className="bg-muted border text-foreground p-4 rounded-lg flex items-start gap-3">
            <AlertCircle className={`h-5 w-5 mt-0.5 shrink-0 ${item.severity === 'CRITICAL' || item.severity === 'HIGH' ? 'text-rose-500' : 'text-primary'}`} />
            <div>
              <h4 className="font-semibold text-sm">Variance Overview</h4>
              <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Expected</p>
                  <p className="font-medium">{item.expectedValue} {item.unit}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Actual</p>
                  <p className="font-medium">{item.actualValue} {item.unit}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground text-xs">Difference</p>
                  <p className={`font-semibold ${item.variance && item.variance < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {item.variance} {item.unit}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Source</p>
                <p className="font-medium">{item.sourceType.replace(/_/g, " ")}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <p className="font-medium">{item.status.replace("_", " ")}</p>
              </div>
              {item.shiftId && (
                <div>
                  <p className="text-muted-foreground">Shift</p>
                  <p className="font-medium">{item.shiftId}</p>
                </div>
              )}
              {item.attendantName && (
                <div>
                  <p className="text-muted-foreground">Attendant</p>
                  <p className="font-medium">{item.attendantName}</p>
                </div>
              )}
            </div>

            {item.resolutionNotes && (
              <div>
                <p className="text-sm text-muted-foreground">Resolution Notes</p>
                <p className="font-medium text-sm mt-1 p-3 bg-muted rounded-md italic">{item.resolutionNotes}</p>
              </div>
            )}
          </div>

          {!isResolvedOrDismissed && isReviewing && (
            <div className="space-y-2 pt-4 border-t">
              <Label htmlFor="notes">Resolution Notes / Dismissal Reason</Label>
              <Textarea 
                id="notes" 
                placeholder="Required to resolve or dismiss..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isMutating}
              />
            </div>
          )}
        </div>

        <SheetFooter className="flex-col sm:flex-row gap-2 mt-auto">
          {!isResolvedOrDismissed && isOpenStatus && (
            <Button 
              className="w-full"
              onClick={handleStartReview}
              disabled={isMutating}
            >
              {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Start Review
            </Button>
          )}

          {!isResolvedOrDismissed && isReviewing && (
            <>
              <Button 
                variant="outline" 
                className="w-full sm:w-auto"
                onClick={handleDismiss}
                disabled={isMutating || !notes.trim()}
              >
                {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Dismiss
              </Button>
              <Button 
                className="w-full sm:w-auto"
                onClick={handleResolve}
                disabled={isMutating || !notes.trim()}
              >
                {isMutating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Resolve Variance
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
