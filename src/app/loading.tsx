import { DashboardLoadingState } from "@/components/dashboard/DashboardLoadingState";
import { Fuel } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground animate-pulse">
          <Fuel className="h-4 w-4" />
        </div>
        <span>Loading station data...</span>
      </div>
      <DashboardLoadingState />
    </div>
  );
}
