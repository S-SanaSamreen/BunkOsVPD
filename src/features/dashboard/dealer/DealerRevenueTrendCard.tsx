"use client";

import * as React from "react";
import { TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DashboardChartPoint } from "@/types/dashboard";
import { formatCurrency } from "@/lib/utils";

interface DealerRevenueTrendCardProps {
  trendByRange?: {
    today: DashboardChartPoint[];
    sevenDays: DashboardChartPoint[];
    thirtyDays: DashboardChartPoint[];
  };
  fallbackData?: DashboardChartPoint[];
  className?: string;
}

type RangeOption = "today" | "sevenDays" | "thirtyDays";

export function DealerRevenueTrendCard({
  trendByRange,
  fallbackData = [],
  className,
}: DealerRevenueTrendCardProps) {
  const [selectedRange, setSelectedRange] = React.useState<RangeOption>("today");
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const activeData: DashboardChartPoint[] = React.useMemo(() => {
    if (trendByRange && trendByRange[selectedRange]) {
      return trendByRange[selectedRange];
    }
    return fallbackData;
  }, [trendByRange, selectedRange, fallbackData]);

  const rangeDescriptions: Record<RangeOption, string> = {
    today: "Hourly revenue velocity across fuel dispensers (06:00 - 18:00)",
    sevenDays: "Daily revenue progression over the past 7 days (Mon - Sun)",
    thirtyDays: "Weekly revenue performance over the current billing cycle",
  };

  const maxValue = Math.max(...activeData.map((d) => d.value), 1);
  const minValue = Math.min(...activeData.map((d) => d.value), 0);
  const range = maxValue - minValue || 1;

  // Chart coordinates
  const svgWidth = 640;
  const svgHeight = 220;
  const paddingX = 24;
  const paddingY = 24;
  const usableWidth = svgWidth - paddingX * 2;
  const usableHeight = svgHeight - paddingY * 2;

  const points = activeData.map((d, index) => {
    const x = paddingX + (index / (activeData.length - 1 || 1)) * usableWidth;
    const normalizedY = (d.value - minValue) / range;
    const y = svgHeight - paddingY - normalizedY * usableHeight;
    return { x, y, ...d };
  });

  const linePath = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, "");

  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x},${svgHeight - paddingY} L ${points[0].x},${svgHeight - paddingY} Z`
    : "";

  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <CardTitle className="text-base font-semibold text-foreground">
                Revenue Trajectory
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              {rangeDescriptions[selectedRange]}
            </CardDescription>
          </div>

          {/* Timeframe Switcher */}
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-1 self-start sm:self-auto">
            <Button
              variant={selectedRange === "today" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5 text-xs font-medium"
              onClick={() => setSelectedRange("today")}
            >
              Today
            </Button>
            <Button
              variant={selectedRange === "sevenDays" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5 text-xs font-medium"
              onClick={() => setSelectedRange("sevenDays")}
            >
              7 Days
            </Button>
            <Button
              variant={selectedRange === "thirtyDays" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5 text-xs font-medium"
              onClick={() => setSelectedRange("thirtyDays")}
            >
              30 Days
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-1">
        {activeData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-xs text-muted-foreground">
            No revenue data available for this range.
          </div>
        ) : (
          <div className="space-y-3">
            {/* SVG Visualizer */}
            <div className="relative w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-44 sm:h-52 overflow-visible select-none"
              >
                <defs>
                  <linearGradient id="revenueAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0284c7" stopOpacity="0.35" />
                    <stop offset="90%" stopColor="#0284c7" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Gridlines */}
                {[0, 0.33, 0.66, 1].map((ratio) => {
                  const y = paddingY + ratio * usableHeight;
                  return (
                    <line
                      key={ratio}
                      x1={paddingX}
                      y1={y}
                      x2={svgWidth - paddingX}
                      y2={y}
                      stroke="currentColor"
                      className="text-border/60"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                {/* Area Fill */}
                <path d={areaPath} fill="url(#revenueAreaGradient)" />

                {/* Line Path */}
                <path
                  d={linePath}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data Points */}
                {points.map((pt, i) => (
                  <g key={i}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredIdx === i ? 6 : 3.5}
                      className="fill-background stroke-sky-600 transition-all cursor-pointer"
                      strokeWidth="2.5"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  </g>
                ))}
              </svg>

              {/* Interactive Tooltip Card */}
              {hoveredIdx !== null && points[hoveredIdx] && (
                <div
                  className="absolute pointer-events-none z-10 px-2.5 py-1.5 rounded-md border border-border bg-popover text-popover-foreground shadow-md text-xs font-mono"
                  style={{
                    left: `${(points[hoveredIdx].x / svgWidth) * 100}%`,
                    top: `${(points[hoveredIdx].y / svgHeight) * 100}%`,
                    transform: "translate(-50%, -125%)",
                  }}
                >
                  <div className="font-semibold text-foreground">
                    {formatCurrency(points[hoveredIdx].value)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {points[hoveredIdx].label}
                  </div>
                </div>
              )}
            </div>

            {/* X-Axis Labels */}
            <div className="flex justify-between items-center px-2 text-[11px] font-mono text-muted-foreground border-t border-border/50 pt-2">
              {points.map((pt, i) => (
                <span
                  key={i}
                  className={`cursor-pointer transition-colors ${
                    hoveredIdx === i ? "text-primary font-bold" : ""
                  }`}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {pt.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
