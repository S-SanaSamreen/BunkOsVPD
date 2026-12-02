"use client";

import * as React from "react";
import { Search, Sparkles, Plus, Save, AlertCircle } from "lucide-react";
import {
  LubricantCatalogInput,
  LubricantCategory,
  LubricantNetUnit,
  LubricantPackOption,
  LubricantProduct,
  LubricantUnitKind,
} from "@/types/lubricants";
import { LUBRICANT_CATEGORIES } from "@/mocks/lubricants/lubricantMockData";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LubricantCatalogFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProduct: LubricantProduct | null;
  catalog: LubricantProduct[];
  suggestions: LubricantProduct[];
  isMutating?: boolean;
  onSave: (input: LubricantCatalogInput, editingId?: string) => Promise<void>;
}

const UNIT_KIND_OPTIONS: Array<{ value: LubricantUnitKind; label: string; plural: string }> = [
  { value: "bottles", label: "Bottle", plural: "Bottles" },
  { value: "packets", label: "Packet / Pouch", plural: "Packets" },
  { value: "cans", label: "Can", plural: "Cans" },
  { value: "jars", label: "Jar", plural: "Jars" },
  { value: "buckets", label: "Bucket", plural: "Buckets" },
  { value: "ml", label: "Loose ml", plural: "ml" },
  { value: "L", label: "Loose L", plural: "L" },
  { value: "g", label: "Loose g", plural: "g" },
  { value: "kg", label: "Loose kg", plural: "kg" },
];

const NET_UNIT_OPTIONS: LubricantNetUnit[] = ["ml", "L", "g", "kg"];

function DialogFormBody({
  editingProduct,
  catalog,
  suggestions,
  isMutating,
  onSave,
  onClose,
}: {
  editingProduct: LubricantProduct | null;
  catalog: LubricantProduct[];
  suggestions: LubricantProduct[];
  isMutating?: boolean;
  onSave: (input: LubricantCatalogInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}) {
  const isEdit = !!editingProduct;
  const primaryPack = editingProduct?.packOptions[0];

  const [name, setName] = React.useState(editingProduct?.name || "");
  const [showSuggestions, setShowSuggestions] = React.useState(!isEdit);
  const [category, setCategory] = React.useState<LubricantCategory>(
    editingProduct?.category || "Engine Oils"
  );
  const [subCategory, setSubCategory] = React.useState(
    editingProduct?.subCategory || ""
  );
  const [gradeOrVariant, setGradeOrVariant] = React.useState(
    editingProduct?.gradeOrVariant || ""
  );
  const [vehicleApplication, setVehicleApplication] = React.useState(
    editingProduct?.vehicleApplication || ""
  );
  const [unitKind, setUnitKind] = React.useState<LubricantUnitKind>(
    primaryPack?.unitKind || "bottles"
  );
  const [netQuantity, setNetQuantity] = React.useState(
    primaryPack ? String(primaryPack.netQuantity) : "900"
  );
  const [netUnit, setNetUnit] = React.useState<LubricantNetUnit>(
    primaryPack?.netUnit || "ml"
  );
  const [packLabel, setPackLabel] = React.useState(
    primaryPack?.label || "900ml Bottle"
  );
  const [defaultRate, setDefaultRate] = React.useState(
    primaryPack ? String(primaryPack.defaultRate) : "380"
  );
  const [templatePackOptions, setTemplatePackOptions] = React.useState<
    LubricantPackOption[] | undefined
  >(undefined);
  const [formError, setFormError] = React.useState<string | null>(null);

  const existingNames = React.useMemo(
    () => new Set(catalog.map((c) => c.name.toLowerCase())),
    [catalog]
  );

  const matchingSuggestions = React.useMemo(() => {
    if (isEdit) return [];
    const q = name.trim().toLowerCase();
    const list = suggestions.filter((item) => {
      if (!q) return !existingNames.has(item.name.toLowerCase());
      return (
        item.name.toLowerCase().includes(q) ||
        item.gradeOrVariant.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.subCategory.toLowerCase().includes(q) ||
        item.vehicleApplication.toLowerCase().includes(q)
      );
    });
    return list.slice(0, 8);
  }, [isEdit, name, suggestions, existingNames]);

  const applySuggestion = (item: LubricantProduct) => {
    const defPack =
      item.packOptions.find((p) => p.id === item.defaultPackId) ||
      item.packOptions[0];

    setName(item.name);
    setCategory(item.category);
    setSubCategory(item.subCategory);
    setGradeOrVariant(item.gradeOrVariant);
    setVehicleApplication(item.vehicleApplication);
    if (defPack) {
      setUnitKind(defPack.unitKind);
      setNetQuantity(String(defPack.netQuantity));
      setNetUnit(defPack.netUnit);
      setPackLabel(defPack.label);
      setDefaultRate(String(defPack.defaultRate));
    }
    setTemplatePackOptions(item.packOptions);
    setShowSuggestions(false);
    setFormError(null);
  };

  const handleUnitMetaChange = (
    nextKind: LubricantUnitKind,
    nextQty: string,
    nextNetUnit: LubricantNetUnit
  ) => {
    setUnitKind(nextKind);
    setNetQuantity(nextQty);
    setNetUnit(nextNetUnit);
    const kindMeta = UNIT_KIND_OPTIONS.find((u) => u.value === nextKind);
    if (kindMeta) {
      const singular = kindMeta.label.replace("Loose ", "");
      setPackLabel(
        nextKind === "ml" || nextKind === "L" || nextKind === "g" || nextKind === "kg"
          ? `Loose (${nextNetUnit})`
          : `${nextQty}${nextNetUnit} ${singular}`
      );
    }
    setTemplatePackOptions(undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError("Please enter or select a lubricant name.");
      return;
    }

    const parsedQty = parseFloat(netQuantity);
    const parsedRate = parseFloat(defaultRate);

    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      setFormError("Pack size quantity must be greater than 0.");
      return;
    }
    if (Number.isNaN(parsedRate) || parsedRate < 0) {
      setFormError("Selling rate (₹) cannot be negative.");
      return;
    }

    const kindMeta = UNIT_KIND_OPTIONS.find((u) => u.value === unitKind);
    const unitLabel = kindMeta?.plural || unitKind;

    try {
      await onSave(
        {
          name: name.trim(),
          category,
          subCategory: subCategory.trim() || category,
          gradeOrVariant: gradeOrVariant.trim() || "Standard",
          vehicleApplication:
            vehicleApplication.trim() || "All Compatible Vehicles",
          packLabel: packLabel.trim() || `${parsedQty}${netUnit}`,
          unitKind,
          unitLabel,
          netQuantity: parsedQty,
          netUnit,
          defaultRate: parsedRate,
          packOptions: templatePackOptions,
        },
        editingProduct?.id
      );
      onClose();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save lubricant."
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
    >
      <DialogHeader className="px-5 pt-5 pb-3 pr-10 border-b border-border/50 shrink-0">
        <DialogTitle>
          {isEdit ? "Edit Lubricant Details" : "Add New Lubricant to Catalog"}
        </DialogTitle>
        <DialogDescription className="text-xs">
          {isEdit
            ? "Update product details, pack size, unit, or selling price (₹) in the Bunk Lubricant Catalog."
            : "Search or type a lubricant name to get petrol bunk suggestions with auto-filled category, pack size, and price."}
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 min-h-0">
        {formError && (
          <Alert variant="destructive" className="py-2.5">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">{formError}</AlertDescription>
          </Alert>
        )}

        {/* Search / Name Input with Suggestions */}
        <div className="space-y-1.5 relative">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="lub-name-input" className="text-xs font-semibold">
              Lubricant Name {!isEdit && "(Search for suggestions)"}
            </Label>
            {!isEdit && matchingSuggestions.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSuggestions((v) => !v)}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                {showSuggestions ? "Hide suggestions" : "Show suggestions"}
              </button>
            )}
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              id="lub-name-input"
              placeholder="Type e.g. 4T 20W-40, PCMO 5W-30, DOT 4, Coolant, MP3 Grease..."
              value={name}
              onFocus={() => !isEdit && setShowSuggestions(true)}
              onChange={(e) => {
                setName(e.target.value);
                setTemplatePackOptions(undefined);
                if (!isEdit) setShowSuggestions(true);
              }}
              className="pl-9 h-9 text-xs"
              autoComplete="off"
            />
          </div>

          {!isEdit && showSuggestions && matchingSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 rounded-lg border-2 border-primary/30 bg-slate-50 dark:bg-slate-900 shadow-[0_14px_34px_rgba(15,23,42,0.22)] overflow-hidden">
              <div className="px-3 py-2 bg-slate-200/90 dark:bg-slate-800 border-b border-border flex items-center justify-between text-[11px] font-semibold text-foreground">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Suggested Petrol Bunk Lubricants
                </span>
                <button
                  type="button"
                  onClick={() => setShowSuggestions(false)}
                  className="text-[11px] text-muted-foreground hover:text-foreground font-medium"
                >
                  Close
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto divide-y divide-border bg-slate-50 dark:bg-slate-900">
                {matchingSuggestions.map((item) => {
                  const alreadyAdded = existingNames.has(item.name.toLowerCase());
                  const defPack =
                    item.packOptions.find((p) => p.id === item.defaultPackId) ||
                    item.packOptions[0];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => applySuggestion(item)}
                      className="w-full text-left px-3 py-2.5 bg-white/80 dark:bg-slate-900 hover:bg-primary/10 dark:hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {item.category} • {item.vehicleApplication}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {alreadyAdded ? (
                          <Badge variant="secondary" className="text-[10px]">
                            Added
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 border-border"
                          >
                            {defPack?.label} • ₹{defPack?.defaultRate}
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

      {/* Category & Grade */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Category</Label>
          <Select
            value={category}
            onValueChange={(v) => setCategory(v as LubricantCategory)}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LUBRICANT_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat} className="text-xs">
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lub-grade-input" className="text-xs font-semibold">
            Grade / Variant
          </Label>
          <Input
            id="lub-grade-input"
            placeholder="e.g. 20W-40, DOT 4, AP3, 40ml Pouch"
            value={gradeOrVariant}
            onChange={(e) => setGradeOrVariant(e.target.value)}
            className="h-9 text-xs"
          />
        </div>
      </div>

      {/* Vehicle Application */}
      <div className="space-y-1.5">
        <Label htmlFor="lub-usage-input" className="text-xs font-semibold">
          Vehicle / Usage
        </Label>
        <Input
          id="lub-usage-input"
          placeholder="e.g. Bikes & Scooters, BS6 Diesel Trucks, Cars"
          value={vehicleApplication}
          onChange={(e) => setVehicleApplication(e.target.value)}
          className="h-9 text-xs"
        />
      </div>

      {/* Pack Size, Unit & Cost */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Container / Unit</Label>
          <Select
            value={unitKind}
            onValueChange={(v) =>
              handleUnitMetaChange(v as LubricantUnitKind, netQuantity, netUnit)
            }
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNIT_KIND_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lub-net-qty" className="text-xs font-semibold">
            Size / Qty
          </Label>
          <Input
            id="lub-net-qty"
            type="number"
            min="0.01"
            step="0.01"
            value={netQuantity}
            onChange={(e) =>
              handleUnitMetaChange(unitKind, e.target.value, netUnit)
            }
            className="h-9 text-xs font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Measure</Label>
          <Select
            value={netUnit}
            onValueChange={(v) =>
              handleUnitMetaChange(unitKind, netQuantity, v as LubricantNetUnit)
            }
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NET_UNIT_OPTIONS.map((u) => (
                <SelectItem key={u} value={u} className="text-xs">
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="lub-rate-input" className="text-xs font-semibold">
            Price / Unit (₹)
          </Label>
          <Input
            id="lub-rate-input"
            type="number"
            min="0"
            step="0.01"
            value={defaultRate}
            onChange={(e) => {
              setDefaultRate(e.target.value);
              setTemplatePackOptions(undefined);
            }}
            className="h-9 text-xs font-mono font-semibold"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="lub-pack-label" className="text-xs font-semibold">
          Pack Display Label
        </Label>
        <Input
          id="lub-pack-label"
          placeholder="e.g. 900ml Bottle, 20ml Pouch (Packet), 10L Can"
          value={packLabel}
          onChange={(e) => {
            setPackLabel(e.target.value);
            setTemplatePackOptions(undefined);
          }}
          className="h-9 text-xs"
        />
      </div>
      </div>

      <DialogFooter className="px-5 py-3.5 border-t border-border/60 bg-muted/20 shrink-0">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isMutating} className="gap-1.5">
          {isEdit ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{isEdit ? "Save Changes" : "Add Lubricant"}</span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LubricantCatalogFormDialog({
  open,
  onOpenChange,
  editingProduct,
  catalog,
  suggestions,
  isMutating,
  onSave,
}: LubricantCatalogFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-xl max-h-[88vh] flex flex-col gap-0 p-0 overflow-hidden">
        {open && (
          <DialogFormBody
            key={editingProduct?.id || "add-new"}
            editingProduct={editingProduct}
            catalog={catalog}
            suggestions={suggestions}
            isMutating={isMutating}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
