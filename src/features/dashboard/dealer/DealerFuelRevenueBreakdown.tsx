"use client";

import * as React from "react";
import { Droplets } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DealerFuelRevenueItem } from "@/types/dashboard";
import { formatCurrency, formatVolume } from "@/lib/utils";

interface DealerFuelRevenueBreakdownProps {
  fuelRevenue?: DealerFuelRevenueItem[];
  className?: string;
}

const fuelGradeColors: Record<string, string> = {
  MS: "bg-emerald-500",
  HSD: "bg-amber-500",
  XP95: "bg-purple-500",
  CNG: "bg-sky-500",
};

export function DealerFuelRevenueBreakdown({
  fuelRevenue = [],
  className,
}: DealerFuelRevenueBreakdownProps) {
  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold text-foreground">
              Revenue by Fuel Type
            </CardTitle>
          </div>
          <Badge variant="outline" size="sm" className="font-mono">
            {fuelRevenue.length} Fuel Grades
          </Badge>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          Financial sales contribution categorized by fuel product.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 pt-1 space-y-4">
        {fuelRevenue.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            No fuel revenue breakdown available.
          </div>
        ) : (
          fuelRevenue.map((item) => {
            const barColor = fuelGradeColors[item.code] || "bg-primary";
            return (
              <div key={item.code} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{item.fuelType}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      @{formatCurrency(item.ratePerUnit)}/{item.unit}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-foreground">
                      {formatCurrency(item.revenue)}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono ml-2">
                      ({item.percentage.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${Math.min(item.percentage, 100)}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-muted-foreground font-mono">
                  <span>Dispensed: {formatVolume(item.volume)}</span>
                  <span>{item.percentage.toFixed(1)}% of total sales</span>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
