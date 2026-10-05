"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, ArrowUpDown, ChevronRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { DealerStationRevenueRanking } from "@/types/dashboard";
import { formatCurrency, formatVolume } from "@/lib/utils";

interface DealerStationRevenueTableProps {
  rankings?: DealerStationRevenueRanking[];
  selectedStationId?: string;
  onSelectStation?: (stationId: string) => void;
  className?: string;
}

export function DealerStationRevenueTable({
  rankings = [],
  selectedStationId,
  onSelectStation,
  className,
}: DealerStationRevenueTableProps) {
  const [sortAsc, setSortAsc] = React.useState(false);

  const sortedRankings = React.useMemo(() => {
    return [...rankings].sort((a, b) => {
      return sortAsc ? a.revenue - b.revenue : b.revenue - a.revenue;
    });
  }, [rankings, sortAsc]);

  return (
    <Card className={className}>
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-base font-semibold text-foreground">
                Revenue by Station
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Station-level financial revenue contributions and volume breakdown.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1 font-mono"
              onClick={() => setSortAsc(!sortAsc)}
            >
              <ArrowUpDown className="h-3 w-3" />
              <span>Revenue: {sortAsc ? "Low to High" : "High to Low"}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-1">
        {rankings.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No station revenue records found.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block rounded-lg border border-border bg-card shadow-xs overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[240px]">Station</TableHead>
                    <TableHead className="text-right">Gross Revenue</TableHead>
                    <TableHead className="text-center w-[160px]">Revenue Share</TableHead>
                    <TableHead className="text-right">Fuel Volume</TableHead>
                    <TableHead className="text-right">Transactions</TableHead>
                    <TableHead className="text-center">Trend</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedRankings.map((stn) => {
                    const isSelected = selectedStationId === stn.id;
                    return (
                      <TableRow
                        key={stn.id}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/40"
                        }`}
                        onClick={() => onSelectStation?.(stn.id)}
                      >
                        <TableCell className="font-medium text-xs">
                          <div>
                            <p className="font-semibold text-foreground leading-tight">{stn.name}</p>
                            <p className="text-[10px] text-muted-foreground font-mono">
                              {stn.code} • {stn.location}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums font-bold text-foreground">
                          {formatCurrency(stn.revenue)}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                              <span>{stn.revenueSharePercent.toFixed(1)}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${Math.min(stn.revenueSharePercent, 100)}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                          {formatVolume(stn.volumeLitres)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                          {stn.transactionCount.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="text-center">
                          <span
                            className={`inline-flex items-center text-xs font-semibold ${
                              stn.trendDirection === "up"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : stn.trendDirection === "down"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {stn.trendDirection === "up" && <TrendingUp className="h-3 w-3 mr-0.5" />}
                            {stn.trendDirection === "down" && <TrendingDown className="h-3 w-3 mr-0.5" />}
                            {stn.trendDirection === "neutral" && <Minus className="h-3 w-3 mr-0.5" />}
                            {stn.growthTrend}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link href={`/dealer/analytics?stationId=${stn.id}`}>
                              Analytics
                              <ChevronRight className="h-3 w-3" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card List View (<768px) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {sortedRankings.map((stn) => (
                <div
                  key={stn.id}
                  className="rounded-lg border border-border p-4 space-y-3 bg-card shadow-xs"
                  onClick={() => onSelectStation?.(stn.id)}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{stn.name}</h4>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {stn.code} • {stn.location}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-foreground">
                      {formatCurrency(stn.revenue)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground font-mono">
                      <span>Share of Total:</span>
                      <span className="font-semibold text-foreground">{stn.revenueSharePercent.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${Math.min(stn.revenueSharePercent, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50 text-center font-mono text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block">Volume</span>
                      <span className="font-semibold">{formatVolume(stn.volumeLitres)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block">Sales Tx</span>
                      <span className="font-semibold">{stn.transactionCount}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block">Growth</span>
                      <span className="font-semibold text-emerald-600">{stn.growthTrend}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
