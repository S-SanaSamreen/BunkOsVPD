"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Droplets,
  Search,
  Save,
  Send,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  Plus,
  Minus,
  Gauge,
  Package,
  IndianRupee,
  Loader2,
  RotateCcw,
  ArrowRightLeft,
  Trash2,
} from "lucide-react";
import {
  LubricantCategory,
  LubricantProduct,
  LubricantSaleEntry,
  LubricantSaleInput,
} from "@/types/lubricants";
import {
  LUBRICANT_CATEGORIES,
  getTodayDateString,
} from "@/mocks/lubricants/lubricantMockData";
import {
  formatLubricantBaseQty,
  formatLubricantEntryQty,
} from "../services/lubricantService";
import { useLubricants } from "../hooks/useLubricants";
import { LubricantStatusBadge } from "./LubricantStatusBadge";
import { useAttendantShiftHistory } from "@/features/shifts/hooks/useAttendantShiftHistory";
import { useAuth } from "@/lib/auth/AuthContext";
import { useShell } from "@/components/layout/ShellContext";
import { ROUTES } from "@/lib/constants/routes";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface DraftLine {
  key: string; // `${productId}::${packOptionId}`
  productId: string;
  packOptionId: string;
  openingQty: string;
  closingQty: string;
  unitRate: string;
  notes: string;
}

export function AttendantLubricantsView() {
  const router = useRouter();
  const { user: authUser, logout } = useAuth();
  const { currentStation } = useShell();
  const { activeShift, selectedShift } = useAttendantShiftHistory();

  const currentShift = selectedShift || activeShift;
  const stationId =
    currentShift?.stationId || authUser?.stationId || currentStation?.id || "stn-01";
  const shiftId = currentShift?.id || "sh-01";
  const shiftCode = currentShift?.shiftCode || "SH-DAILY";
  const attendantId = authUser?.id || "usr-attendant-01";
  const attendantName = authUser?.fullName || "Ramesh Kannan";

  const [saleDate, setSaleDate] = React.useState<string>(getTodayDateString());
  const [selectedCategory, setSelectedCategory] = React.useState<LubricantCategory | "ALL">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showEnteredOnly, setShowEnteredOnly] = React.useState(false);

  const [extraPackKeys, setExtraPackKeys] = React.useState<Record<string, string[]>>({});
  const [activePackByProduct, setActivePackByProduct] = React.useState<Record<string, string>>(
    {}
  );
  const [draftLines, setDraftLines] = React.useState<Record<string, DraftLine>>({});

  const [actionMessage, setActionMessage] = React.useState<{
    type: "success" | "submitted" | "error";
    title: string;
    description: string;
  } | null>(null);

  const {
    catalog,
    entries,
    isLoading,
    isMutating,
    error,
    saveOrUpdateBatch,
    deleteEntry,
  } = useLubricants({ stationId, saleDate });

  const persistedByKey = React.useMemo(() => {
    const map: Record<string, LubricantSaleEntry> = {};
    for (const entry of entries) {
      if (entry.saleDate !== saleDate) continue;
      const key = `${entry.productId}::${entry.packOptionId}`;
      if (!map[key] || map[key].status === "Verified") {
        map[key] = entry;
      }
    }
    return map;
  }, [entries, saleDate]);

  const persistedLineInfo = React.useMemo(() => {
    const lines: Record<string, DraftLine> = {};
    const activePacks: Record<string, string> = {};
    const extras: Record<string, string[]> = {};

    for (const entry of Object.values(persistedByKey)) {
      const key = `${entry.productId}::${entry.packOptionId}`;
      lines[key] = {
        key,
        productId: entry.productId,
        packOptionId: entry.packOptionId,
        openingQty: String(entry.openingQty),
        closingQty: String(entry.closingQty),
        unitRate: String(entry.unitRate),
        notes: entry.notes || "",
      };

      if (!activePacks[entry.productId]) {
        activePacks[entry.productId] = entry.packOptionId;
      } else if (activePacks[entry.productId] !== entry.packOptionId) {
        const list = extras[entry.productId] || [];
        if (!list.includes(entry.packOptionId)) {
          list.push(entry.packOptionId);
        }
        extras[entry.productId] = list;
      }
    }

    return { lines, activePacks, extras };
  }, [persistedByKey]);

  const effectiveLines = React.useMemo<Record<string, DraftLine>>(() => {
    return {
      ...persistedLineInfo.lines,
      ...draftLines,
    };
  }, [persistedLineInfo.lines, draftLines]);

  const getProductLineKeys = React.useCallback(
    (product: LubricantProduct): string[] => {
      const primaryPackId =
        activePackByProduct[product.id] ||
        persistedLineInfo.activePacks[product.id] ||
        product.defaultPackId;
      const mergedExtras = Array.from(
        new Set([
          ...(persistedLineInfo.extras[product.id] || []),
          ...(extraPackKeys[product.id] || []),
        ])
      );
      const packIds = [primaryPackId, ...mergedExtras.filter((id) => id !== primaryPackId)];
      return packIds.map((packId) => `${product.id}::${packId}`);
    },
    [activePackByProduct, extraPackKeys, persistedLineInfo]
  );

  const updateLineField = (
    product: LubricantProduct,
    packOptionId: string,
    field: keyof Omit<DraftLine, "key" | "productId" | "packOptionId">,
    value: string
  ) => {
    const key = `${product.id}::${packOptionId}`;
    const pack =
      product.packOptions.find((p) => p.id === packOptionId) || product.packOptions[0];

    setDraftLines((prev) => {
      const current = prev[key] ||
        persistedLineInfo.lines[key] || {
          key,
          productId: product.id,
          packOptionId,
          openingQty: "",
          closingQty: "",
          unitRate: String(pack.defaultRate),
          notes: "",
        };
      return {
        ...prev,
        [key]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const adjustQty = (
    product: LubricantProduct,
    packOptionId: string,
    field: "openingQty" | "closingQty",
    delta: number
  ) => {
    const key = `${product.id}::${packOptionId}`;
    const pack =
      product.packOptions.find((p) => p.id === packOptionId) || product.packOptions[0];
    const step = pack.unitKind === "ml" ? delta * 50 : delta;
    const currentVal = parseFloat(effectiveLines[key]?.[field] || "0") || 0;
    const nextVal = Math.max(0, currentVal + step);
    updateLineField(product, packOptionId, field, nextVal === 0 ? "" : String(nextVal));
  };

  const handlePackChange = (product: LubricantProduct, oldPackId: string, newPackId: string) => {
    const oldKey = `${product.id}::${oldPackId}`;
    const newKey = `${product.id}::${newPackId}`;
    const newPack = product.packOptions.find((p) => p.id === newPackId) || product.packOptions[0];

    setActivePackByProduct((prev) => ({ ...prev, [product.id]: newPackId }));
    setDraftLines((prev) => {
      const existingOld = prev[oldKey];
      const next = { ...prev };
      if (existingOld && !persistedByKey[oldKey]) {
        delete next[oldKey];
      }
      if (!next[newKey]) {
        next[newKey] = {
          key: newKey,
          productId: product.id,
          packOptionId: newPackId,
          openingQty: existingOld && !persistedByKey[oldKey] ? existingOld.openingQty : "",
          closingQty: existingOld && !persistedByKey[oldKey] ? existingOld.closingQty : "",
          unitRate: String(newPack.defaultRate),
          notes: existingOld && !persistedByKey[oldKey] ? existingOld.notes : "",
        };
      }
      return next;
    });
  };

  const handleAddExtraPack = (product: LubricantProduct) => {
    const usedPackIds = new Set(getProductLineKeys(product).map((k) => k.split("::")[1]));
    const available = product.packOptions.find((p) => !usedPackIds.has(p.id));
    if (!available) return;

    setExtraPackKeys((prev) => ({
      ...prev,
      [product.id]: [...(prev[product.id] || []), available.id],
    }));
  };

  const filteredCatalog = React.useMemo(() => {
    return catalog.filter((product) => {
      if (selectedCategory !== "ALL" && product.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          product.name.toLowerCase().includes(q) ||
          product.subCategory.toLowerCase().includes(q) ||
          product.gradeOrVariant.toLowerCase().includes(q) ||
          product.vehicleApplication.toLowerCase().includes(q) ||
          product.packOptions.some((p) => p.label.toLowerCase().includes(q));
        if (!matches) return false;
      }
      if (showEnteredOnly) {
        const keys = getProductLineKeys(product);
        const hasAnyReading = keys.some((k) => {
          const line = effectiveLines[k];
          return (
            (line?.openingQty !== undefined && line.openingQty !== "") ||
            (line?.closingQty !== undefined && line.closingQty !== "")
          );
        });
        if (!hasAnyReading) return false;
      }
      return true;
    });
  }, [catalog, selectedCategory, searchQuery, showEnteredOnly, getProductLineKeys, effectiveLines]);

  const liveTotals = React.useMemo(() => {
    let totalOpening = 0;
    let totalClosing = 0;
    let totalSold = 0;
    let totalRevenue = 0;
    let totalLiquidMl = 0;
    let totalGreaseGrams = 0;
    let totalPackets = 0;
    let activeLines = 0;
    let editableLines = 0;
    let invalidCount = 0;
    let missingClosingCount = 0;

    for (const line of Object.values(effectiveLines)) {
      const hasOpen = line.openingQty !== "" && !Number.isNaN(parseFloat(line.openingQty));
      const hasClose = line.closingQty !== "" && !Number.isNaN(parseFloat(line.closingQty));
      if (!hasOpen && !hasClose) continue;

      const openVal = hasOpen ? parseFloat(line.openingQty) : 0;
      const closeVal = hasClose ? parseFloat(line.closingQty) : 0;

      if (openVal === 0 && closeVal === 0) continue;

      const product = catalog.find((p) => p.id === line.productId);
      const pack =
        product?.packOptions.find((pk) => pk.id === line.packOptionId) || product?.packOptions[0];
      if (!product || !pack) continue;

      activeLines += 1;
      const persisted = persistedByKey[line.key];
      if (!persisted || persisted.status !== "Verified") {
        editableLines += 1;
      }

      if (openVal < 0 || closeVal < 0 || (hasClose && closeVal > openVal)) {
        invalidCount += 1;
        continue;
      }

      if (hasOpen && !hasClose) {
        missingClosingCount += 1;
      }

      const effectiveClose = hasClose ? closeVal : openVal;
      const sold = Math.max(0, openVal - effectiveClose);
      const rate = parseFloat(line.unitRate || String(pack.defaultRate)) || 0;

      totalOpening += openVal;
      totalClosing += effectiveClose;
      totalSold += sold;
      totalRevenue += sold * rate;

      if (pack.unitKind === "packets") {
        totalPackets += sold;
      }
      if (pack.baseUnit === "ml") {
        totalLiquidMl += sold * pack.baseQuantity;
      } else {
        totalGreaseGrams += sold * pack.baseQuantity;
      }
    }

    return {
      activeLines,
      editableLines,
      invalidCount,
      missingClosingCount,
      totalOpening,
      totalClosing,
      totalSold,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalLiquidMl,
      totalGreaseGrams,
      totalPackets,
    };
  }, [effectiveLines, catalog, persistedByKey]);

  const handleSave = async (submitToManager: boolean) => {
    setActionMessage(null);
    const inputs: LubricantSaleInput[] = [];
    const errors: string[] = [];

    for (const line of Object.values(effectiveLines)) {
      const persisted = persistedByKey[line.key];
      if (persisted?.status === "Verified") continue;

      const hasOpen = line.openingQty !== "" && !Number.isNaN(parseFloat(line.openingQty));
      const hasClose = line.closingQty !== "" && !Number.isNaN(parseFloat(line.closingQty));
      if (!hasOpen && !hasClose) continue;

      const product = catalog.find((p) => p.id === line.productId);
      const pack = product?.packOptions.find((pk) => pk.id === line.packOptionId);
      if (!product || !pack) continue;

      const openVal = hasOpen ? parseFloat(line.openingQty) : 0;
      const closeVal = hasClose ? parseFloat(line.closingQty) : openVal;

      if (openVal === 0 && closeVal === 0) continue;

      if (openVal < 0 || closeVal < 0) {
        errors.push(`${product.name}: Stock counts cannot be negative.`);
        continue;
      }

      if (hasClose && closeVal > openVal) {
        errors.push(
          `${product.name} (${pack.label}): Closing stock (${closeVal}) cannot be greater than Opening stock (${openVal}).`
        );
        continue;
      }

      if (submitToManager && hasOpen && !hasClose) {
        errors.push(
          `${product.name} (${pack.label}): Please enter Closing stock before submitting.`
        );
        continue;
      }

      inputs.push({
        stationId,
        shiftId,
        shiftCode,
        saleDate,
        attendantId,
        attendantName,
        productId: product.id,
        packOptionId: pack.id,
        openingQty: openVal,
        closingQty: closeVal,
        unitRate: parseFloat(line.unitRate || String(pack.defaultRate)) || pack.defaultRate,
        notes: line.notes.trim() || undefined,
        status: submitToManager ? "Submitted" : "Draft",
      });
    }

    if (errors.length > 0) {
      setActionMessage({
        type: "error",
        title: "Invalid Stock Readings",
        description: errors[0],
      });
      return;
    }

    if (inputs.length === 0) {
      setActionMessage({
        type: "error",
        title: "No stock readings entered",
        description:
          "Enter Opening and Closing counts (in packets, ml, bottles, cans, jars, or buckets) before saving.",
      });
      return;
    }

    try {
      const saved = await saveOrUpdateBatch(inputs, submitToManager);
      setActionMessage({
        type: submitToManager ? "submitted" : "success",
        title: submitToManager ? "Sent to Manager Dashboard" : "Draft Saved",
        description: submitToManager
          ? `${saved.length} lubricant reading(s) (${formatCurrency(
              liveTotals.totalRevenue
            )} total sales) submitted and routed directly to the Station Manager Dashboard.`
          : `${saved.length} lubricant reading(s) saved as draft.`,
      });
    } catch (err: unknown) {
      setActionMessage({
        type: "error",
        title: "Save Failed",
        description: err instanceof Error ? err.message : "Could not save lubricant records.",
      });
    }
  };

  const handleSwitchToManager = async () => {
    await logout();
    router.push(`${ROUTES.LOGIN}?role=STATION_MANAGER`);
  };

  const groupedCatalog = React.useMemo(() => {
    const groups: Partial<Record<LubricantCategory, LubricantProduct[]>> = {};
    for (const product of filteredCatalog) {
      if (!groups[product.category]) {
        groups[product.category] = [];
      }
      groups[product.category]!.push(product);
    }
    return groups;
  }, [filteredCatalog]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-28 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
            <Link href={ROUTES.ATTENDANT.DASHBOARD}>
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Lubricants Stock &amp; Sales Readings
              </h1>
              <Badge variant="outline" className="font-mono text-[10px]">
                {shiftCode}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Enter Opening Stock and Closing Stock (Closing must be less than or equal to Opening). Sold quantity (Opening − Closing) is routed directly to the Manager Dashboard.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Label htmlFor="lub-sale-date" className="text-xs text-muted-foreground whitespace-nowrap">
            Date:
          </Label>
          <Input
            id="lub-sale-date"
            type="date"
            value={saleDate}
            onChange={(e) => {
              setSaleDate(e.target.value);
              setDraftLines({});
              setActivePackByProduct({});
              setExtraPackKeys({});
              setActionMessage(null);
            }}
            className="h-8 w-36 text-xs font-mono"
          />
        </div>
      </div>

      {/* Feedback Alerts */}
      {(error || actionMessage) && (
        <Alert
          variant={actionMessage?.type === "error" || error ? "destructive" : "default"}
          className={cn(
            actionMessage?.type === "submitted" &&
              "bg-emerald-50 text-emerald-950 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-100 dark:border-emerald-800",
            actionMessage?.type === "success" &&
              "bg-sky-50 text-sky-950 border-sky-200 dark:bg-sky-950/30 dark:text-sky-100 dark:border-sky-800"
          )}
        >
          {actionMessage?.type === "error" || error ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          )}
          <AlertTitle>{actionMessage?.title || "Error"}</AlertTitle>
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-1">
            <span>{actionMessage?.description || error}</span>
            {actionMessage?.type === "submitted" && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSwitchToManager}
                className="h-7 text-xs shrink-0 gap-1.5 bg-background"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                <span>Switch to Manager Dashboard</span>
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Opening Stock</span>
              <Gauge className="h-3.5 w-3.5 text-primary" />
            </div>
            <p className="text-lg font-bold font-mono mt-1">
              {liveTotals.totalOpening.toLocaleString()}{" "}
              <span className="text-xs font-normal text-muted-foreground">units</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              Closing remaining: {liveTotals.totalClosing.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Sold (Open − Close)</span>
              <Droplets className="h-3.5 w-3.5 text-amber-500" />
            </div>
            <p className="text-lg font-bold font-mono mt-1">
              {liveTotals.totalSold.toLocaleString()}{" "}
              <span className="text-xs font-normal text-muted-foreground">units</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              {liveTotals.activeLines} item line(s) active
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Net Volume &amp; Packs</span>
              <Package className="h-3.5 w-3.5 text-primary" />
            </div>
            <p className="text-lg font-bold font-mono mt-1">
              {formatLubricantBaseQty(liveTotals.totalLiquidMl, "ml")}
            </p>
            <p className="text-[11px] font-mono text-muted-foreground truncate">
              {liveTotals.totalPackets} Packets •{" "}
              {formatLubricantBaseQty(liveTotals.totalGreaseGrams, "g")} Grease
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Lub Sales</span>
              <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <p className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1">
              {formatCurrency(liveTotals.totalRevenue)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {liveTotals.invalidCount > 0 ? (
                <span className="text-destructive font-semibold">
                  {liveTotals.invalidCount} invalid reading(s)
                </span>
              ) : (
                "All readings valid"
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Filter Pills & Search */}
      <Card className="border-border bg-card shadow-xs">
        <CardContent className="p-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search lubricant, grade (10W-30, 5W-30, EP-90, DOT 4, AP3, AdBlue, 20ml)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button
              variant={showEnteredOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setShowEnteredOnly((v) => !v)}
              className="h-9 text-xs whitespace-nowrap"
            >
              {showEnteredOnly
                ? "Showing Entered Only"
                : `Entered Only (${liveTotals.activeLines})`}
            </Button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant={selectedCategory === "ALL" ? "default" : "outline"}
              size="sm"
              className="h-7 text-xs px-2.5"
              onClick={() => setSelectedCategory("ALL")}
            >
              All ({catalog.length})
            </Button>
            {LUBRICANT_CATEGORIES.map((cat) => {
              const count = catalog.filter((p) => p.category === cat).length;
              return (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "outline"}
                  size="sm"
                  className="h-7 text-xs px-2.5"
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat} ({count})
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Catalog Entry Sections */}
      {isLoading && entries.length === 0 ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-32 rounded-lg bg-card border border-border" />
          <div className="h-32 rounded-lg bg-card border border-border" />
        </div>
      ) : filteredCatalog.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-8 text-center space-y-2">
            <Droplets className="h-8 w-8 text-muted-foreground mx-auto opacity-60" />
            <p className="text-sm font-medium">No matching lubricants found</p>
            <p className="text-xs text-muted-foreground">
              Try clearing your search or switching back to &quot;All&quot; categories.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory("ALL");
                setSearchQuery("");
                setShowEnteredOnly(false);
              }}
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {LUBRICANT_CATEGORIES.map((category) => {
            const products = groupedCatalog[category];
            if (!products || products.length === 0) return null;

            return (
              <div key={category} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-primary" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                      {category}
                    </h2>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {products.length} items
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {products.map((product) => {
                    const lineKeys = getProductLineKeys(product);
                    const canAddMorePacks = lineKeys.length < product.packOptions.length;

                    return (
                      <Card key={product.id} className="border-border bg-card shadow-xs">
                        <CardHeader className="p-3.5 pb-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <CardTitle className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                                {product.name}
                              </CardTitle>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] px-1.5 py-0 font-mono"
                                >
                                  {product.gradeOrVariant}
                                </Badge>
                                <span className="text-[10px] text-muted-foreground">
                                  {product.vehicleApplication}
                                </span>
                              </div>
                            </div>

                            {canAddMorePacks && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAddExtraPack(product)}
                                className="h-7 px-2 text-[11px] text-primary shrink-0"
                                title="Log an additional pack size / ml unit for this lubricant"
                              >
                                <Plus className="h-3 w-3 mr-1" />
                                Pack/ml
                              </Button>
                            )}
                          </div>
                        </CardHeader>

                        <CardContent className="p-3.5 pt-1 space-y-3">
                          {lineKeys.map((key, idx) => {
                            const packId = key.split("::")[1];
                            const pack =
                              product.packOptions.find((pk) => pk.id === packId) ||
                              product.packOptions[0];
                            const persisted = persistedByKey[key];
                            const isVerified = persisted?.status === "Verified";
                            const line = effectiveLines[key] || {
                              key,
                              productId: product.id,
                              packOptionId: pack.id,
                              openingQty: "",
                              closingQty: "",
                              unitRate: String(pack.defaultRate),
                              notes: "",
                            };

                            const hasOpen =
                              line.openingQty !== "" && !Number.isNaN(parseFloat(line.openingQty));
                            const hasClose =
                              line.closingQty !== "" && !Number.isNaN(parseFloat(line.closingQty));
                            const openVal = hasOpen ? parseFloat(line.openingQty) : 0;
                            const closeVal = hasClose ? parseFloat(line.closingQty) : 0;

                            const isNegative = (hasOpen && openVal < 0) || (hasClose && closeVal < 0);
                            const isClosingGreater = hasClose && closeVal > openVal;
                            const hasError = isNegative || isClosingGreater;

                            const soldQty =
                              !hasError && hasOpen && hasClose ? Math.max(0, openVal - closeVal) : 0;
                            const rate = parseFloat(line.unitRate || String(pack.defaultRate)) || 0;
                            const lineAmount = soldQty * rate;
                            const lineBaseTotal = soldQty * pack.baseQuantity;

                            return (
                              <div
                                key={key}
                                className={cn(
                                  "p-2.5 rounded-lg border bg-muted/20 space-y-2.5",
                                  hasError &&
                                    "border-destructive bg-destructive/5",
                                  !hasError && soldQty > 0 && "border-primary/40 bg-primary/[0.03]",
                                  persisted?.status === "Returned" &&
                                    !hasError &&
                                    "border-rose-300 bg-rose-50/40 dark:bg-rose-950/20"
                                )}
                              >
                                {/* Pack selector + status */}
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    {idx === 0 ? (
                                      <Select
                                        value={pack.id}
                                        onValueChange={(val) =>
                                          handlePackChange(product, pack.id, val)
                                        }
                                        disabled={isVerified || isMutating}
                                      >
                                        <SelectTrigger className="h-8 text-xs bg-background">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {product.packOptions.map((opt) => (
                                            <SelectItem
                                              key={opt.id}
                                              value={opt.id}
                                              className="text-xs"
                                            >
                                              {opt.label} (₹{opt.defaultRate})
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    ) : (
                                      <div className="flex items-center justify-between">
                                        <Badge variant="outline" className="text-[11px]">
                                          {pack.label}
                                        </Badge>
                                        {!persisted && (
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                            onClick={() =>
                                              setExtraPackKeys((prev) => ({
                                                ...prev,
                                                [product.id]: (prev[product.id] || []).filter(
                                                  (id) => id !== pack.id
                                                ),
                                              }))
                                            }
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {persisted && (
                                    <LubricantStatusBadge status={persisted.status} size="sm" />
                                  )}
                                </div>

                                {persisted?.status === "Returned" && persisted.managerNotes && (
                                  <div className="text-[11px] text-rose-700 dark:text-rose-300 bg-rose-100/60 dark:bg-rose-950/50 px-2 py-1 rounded flex items-center gap-1.5">
                                    <RotateCcw className="h-3 w-3 shrink-0" />
                                    <span>Manager note: {persisted.managerNotes}</span>
                                  </div>
                                )}

                                {/* Opening & Closing stock inputs */}
                                <div className="grid grid-cols-2 gap-2.5">
                                  <div className="space-y-1">
                                    <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                                      Opening ({pack.unitLabel})
                                    </Label>
                                    <div className="flex items-center gap-1">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-7 shrink-0"
                                        disabled={isVerified || isMutating}
                                        onClick={() =>
                                          adjustQty(product, pack.id, "openingQty", -1)
                                        }
                                      >
                                        <Minus className="h-3 w-3" />
                                      </Button>
                                      <Input
                                        type="number"
                                        min="0"
                                        step={pack.unitKind === "ml" ? "10" : "1"}
                                        placeholder="0"
                                        value={line.openingQty}
                                        onChange={(e) =>
                                          updateLineField(
                                            product,
                                            pack.id,
                                            "openingQty",
                                            e.target.value
                                          )
                                        }
                                        disabled={isVerified || isMutating}
                                        className="h-8 text-center font-mono text-xs px-1"
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-7 shrink-0"
                                        disabled={isVerified || isMutating}
                                        onClick={() =>
                                          adjustQty(product, pack.id, "openingQty", 1)
                                        }
                                      >
                                        <Plus className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                                      Closing ({pack.unitLabel})
                                    </Label>
                                    <div className="flex items-center gap-1">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-7 shrink-0"
                                        disabled={isVerified || isMutating}
                                        onClick={() =>
                                          adjustQty(product, pack.id, "closingQty", -1)
                                        }
                                      >
                                        <Minus className="h-3 w-3" />
                                      </Button>
                                      <Input
                                        type="number"
                                        min="0"
                                        max={hasOpen ? openVal : undefined}
                                        step={pack.unitKind === "ml" ? "10" : "1"}
                                        placeholder="0"
                                        value={line.closingQty}
                                        onChange={(e) =>
                                          updateLineField(
                                            product,
                                            pack.id,
                                            "closingQty",
                                            e.target.value
                                          )
                                        }
                                        disabled={isVerified || isMutating}
                                        className={cn(
                                          "h-8 text-center font-mono text-xs px-1",
                                          hasError && "border-destructive text-destructive"
                                        )}
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-7 shrink-0"
                                        disabled={
                                          isVerified ||
                                          isMutating ||
                                          (hasOpen && closeVal >= openVal)
                                        }
                                        onClick={() =>
                                          adjustQty(product, pack.id, "closingQty", 1)
                                        }
                                      >
                                        <Plus className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>

                                {/* Inline validation error */}
                                {isClosingGreater && (
                                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-destructive bg-destructive/10 px-2 py-1 rounded">
                                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                    <span>
                                      Closing count ({closeVal}) cannot be greater than Opening count ({openVal}).
                                    </span>
                                  </div>
                                )}
                                {isNegative && (
                                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-destructive bg-destructive/10 px-2 py-1 rounded">
                                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                    <span>Opening and Closing counts cannot be negative.</span>
                                  </div>
                                )}

                                {/* Rate & Computed Sold */}
                                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60 text-xs">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-muted-foreground">
                                      Rate ₹:
                                    </span>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={line.unitRate}
                                      onChange={(e) =>
                                        updateLineField(
                                          product,
                                          pack.id,
                                          "unitRate",
                                          e.target.value
                                        )
                                      }
                                      disabled={isVerified || isMutating}
                                      className="h-7 w-20 font-mono text-[11px] px-1.5 bg-background"
                                    />
                                  </div>

                                  <div className="text-right">
                                    {hasError ? (
                                      <span className="text-[10px] font-semibold text-destructive">
                                        Fix reading
                                      </span>
                                    ) : hasOpen && !hasClose ? (
                                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                                        Enter Closing to calculate sold
                                      </span>
                                    ) : soldQty > 0 ? (
                                      <>
                                        <span className="font-mono font-bold text-foreground block">
                                          {formatCurrency(lineAmount)}
                                        </span>
                                        <span className="text-[10px] font-mono text-muted-foreground">
                                          Sold:{" "}
                                          {pack.unitKind === "ml"
                                            ? formatLubricantBaseQty(lineBaseTotal, "ml")
                                            : `${soldQty} ${pack.unitLabel} • ${formatLubricantBaseQty(
                                                lineBaseTotal,
                                                pack.baseUnit
                                              )}`}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-[10px] text-muted-foreground">
                                        Sold: 0 (Open − Close)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recorded Readings Ledger for Selected Date */}
      {entries.length > 0 && (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold">
              Recorded Lubricant Readings ({saleDate})
            </CardTitle>
            <CardDescription className="text-xs">
              Entries submitted here appear directly on the Station Manager Dashboard for verification.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="divide-y divide-border/60">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-foreground">
                        {entry.productName}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {entry.packLabel}
                      </Badge>
                      <LubricantStatusBadge status={entry.status} size="sm" />
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                      Opening: {entry.openingQty} • Closing: {entry.closingQty} • Sold:{" "}
                      {formatLubricantEntryQty(entry)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {formatCurrency(entry.totalAmount)}
                    </span>
                    {entry.status === "Draft" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteEntry(entry.id)}
                        disabled={isMutating}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-background/95 backdrop-blur-md border-t shadow-[0_-4px_12px_rgba(0,0,0,0.06)] z-20 md:left-64">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs w-full sm:w-auto justify-between sm:justify-start">
            <div>
              <span className="text-muted-foreground">Total Sales (Open − Close): </span>
              <span className="font-mono font-bold text-foreground">
                {formatCurrency(liveTotals.totalRevenue)}
              </span>
            </div>
            <Badge
              variant={liveTotals.invalidCount > 0 ? "destructive" : "outline"}
              className="font-mono text-[10px]"
            >
              {liveTotals.invalidCount > 0
                ? `${liveTotals.invalidCount} invalid`
                : `${liveTotals.editableLines} ready`}
            </Badge>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              className="flex-1 sm:flex-initial text-xs gap-1.5"
              onClick={() => handleSave(false)}
              disabled={isMutating || liveTotals.editableLines === 0 || liveTotals.invalidCount > 0}
            >
              {isMutating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Save Draft</span>
            </Button>

            <Button
              type="button"
              className="flex-1 sm:flex-initial text-xs gap-1.5"
              onClick={() => handleSave(true)}
              disabled={isMutating || liveTotals.editableLines === 0 || liveTotals.invalidCount > 0}
            >
              {isMutating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Submit to Manager Dashboard</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
