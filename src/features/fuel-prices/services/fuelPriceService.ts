import { FuelPrice, FuelPriceRevision, FuelPriceUpdateFormData } from "@/types/fuel-price";
import { supabase } from "@/lib/supabase";
import { mockFuelPrices, mockFuelPriceRevisions } from "@/mocks/fuel-prices/fuelPriceMockData";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

export interface IFuelPriceService {
  getStationFuelPrices(stationId: string): Promise<FuelPrice[]>;
  getPriceRevisions(stationId: string, fuelTypeId?: string): Promise<FuelPriceRevision[]>;
  updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]>;
}

function toFuelPrice(row: Record<string, unknown>): FuelPrice {
  return {
    id: row.id as string,
    stationId: row.station_id as string,
    fuelType: row.fuel_type as FuelPrice["fuelType"],
    unit: row.unit as FuelPrice["unit"],
    currentPrice: Number(row.current_price),
    previousPrice: Number(row.previous_price),
    priceChange: Number(row.price_change),
    effectiveFrom: row.effective_from as string,
    updatedBy: row.updated_by as string,
    updatedByName: row.updated_by_name as string,
    referenceNote: row.reference_note as string | undefined,
    updatedAt: row.updated_at as string,
  };
}

function toRevision(row: Record<string, unknown>): FuelPriceRevision {
  return {
    id: row.id as string,
    stationId: row.station_id as string,
    fuelType: row.fuel_type as FuelPriceRevision["fuelType"],
    unit: row.unit as FuelPriceRevision["unit"],
    oldPrice: Number(row.old_price),
    newPrice: Number(row.new_price),
    changeAmount: Number(row.change_amount),
    changePercent: Number(row.change_percent),
    effectiveFrom: row.effective_from as string,
    updatedBy: row.updated_by as string,
    updatedByName: row.updated_by_name as string,
    reason: row.reason as string,
    createdAt: row.created_at as string,
  };
}

async function ensureSeeded() {
  const { count } = await supabase.from("fuel_prices").select("*", { count: "exact", head: true });
  if ((count ?? 0) === 0) {
    const priceRows = mockFuelPrices.map((p) => ({
      id: p.id, station_id: p.stationId, fuel_type: p.fuelType, unit: p.unit,
      current_price: p.currentPrice, previous_price: p.previousPrice,
      price_change: p.priceChange, effective_from: p.effectiveFrom,
      updated_by: p.updatedBy, updated_by_name: p.updatedByName,
      reference_note: p.referenceNote ?? null, updated_at: p.updatedAt,
    }));
    await supabase.from("fuel_prices").insert(priceRows);

    const revRows = mockFuelPriceRevisions.map((r) => ({
      id: r.id, station_id: r.stationId, fuel_type: r.fuelType, unit: r.unit,
      old_price: r.oldPrice, new_price: r.newPrice, change_amount: r.changeAmount,
      change_percent: r.changePercent, effective_from: r.effectiveFrom,
      updated_by: r.updatedBy, updated_by_name: r.updatedByName,
      reason: r.reason, created_at: r.createdAt,
    }));
    if (revRows.length > 0) await supabase.from("fuel_price_revisions").insert(revRows);
  }
}

class SupabaseFuelPriceService implements IFuelPriceService {
  async getStationFuelPrices(stationId: string): Promise<FuelPrice[]> {
    await ensureSeeded();
    const { data, error } = await supabase.from("fuel_prices").select("*").eq("station_id", stationId);
    if (error) throw new Error(error.message);
    if (data && data.length > 0) return data.map(toFuelPrice);

    // Fallback defaults
    const now = new Date().toISOString();
    return MOCK_FUEL_TYPES.slice(0, 3).map((ft, idx) => ({
      id: `fp-${stationId}-${ft.id}`, stationId, fuelType: ft, unit: "Litres" as const,
      currentPrice: idx === 0 ? 96.72 : idx === 1 ? 89.62 : 104.5,
      previousPrice: idx === 0 ? 96.72 : idx === 1 ? 89.62 : 104.5,
      priceChange: 0, effectiveFrom: now, updatedBy: "usr-mgr-01",
      updatedByName: "Station Manager", updatedAt: now,
    }));
  }

  async getPriceRevisions(stationId: string, fuelTypeId?: string): Promise<FuelPriceRevision[]> {
    let query = supabase.from("fuel_price_revisions").select("*").eq("station_id", stationId);
    if (fuelTypeId && fuelTypeId !== "ALL") query = query.eq("fuel_type->>id", fuelTypeId);
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(toRevision);
  }

  async updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]> {
    const now = new Date().toISOString();
    const updated: FuelPrice[] = [];

    for (const item of data.updates) {
      if (isNaN(item.newPrice) || item.newPrice <= 0) continue;
      const rounded = Math.round(item.newPrice * 100) / 100;

      const { data: existing } = await supabase.from("fuel_prices").select("*")
        .eq("station_id", data.stationId).eq("fuel_type->>id", item.fuelTypeId).single();

      if (existing) {
        const oldPrice = Number(existing.current_price);
        if (oldPrice === rounded) { updated.push(toFuelPrice(existing)); continue; }
        const change = Math.round((rounded - oldPrice) * 100) / 100;
        const changePct = oldPrice > 0 ? Math.round((change / oldPrice) * 10000) / 100 : 0;

        const { data: row, error } = await supabase.from("fuel_prices")
          .update({ previous_price: oldPrice, current_price: rounded, price_change: change, effective_from: data.effectiveFrom || now, updated_by: data.updatedBy, updated_by_name: data.updatedByName, reference_note: data.reason, updated_at: now })
          .eq("id", existing.id).select().single();
        if (error) throw new Error(error.message);
        updated.push(toFuelPrice(row));

        await supabase.from("fuel_price_revisions").insert({
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          station_id: data.stationId, fuel_type: existing.fuel_type, unit: existing.unit,
          old_price: oldPrice, new_price: rounded, change_amount: change, change_percent: changePct,
          effective_from: data.effectiveFrom || now, updated_by: data.updatedBy,
          updated_by_name: data.updatedByName, reason: data.reason, created_at: now,
        });
      } else {
        const ft = MOCK_FUEL_TYPES.find((f) => f.id === item.fuelTypeId);
        if (!ft) continue;
        const unit = ft.code === "CNG" || ft.code === "LPG" ? "KG" : "Litres";
        const newRow = { id: `fp-${data.stationId}-${ft.id}`, station_id: data.stationId, fuel_type: ft, unit, current_price: rounded, previous_price: rounded, price_change: 0, effective_from: data.effectiveFrom || now, updated_by: data.updatedBy, updated_by_name: data.updatedByName, reference_note: data.reason, updated_at: now };
        const { data: row, error } = await supabase.from("fuel_prices").insert(newRow).select().single();
        if (error) throw new Error(error.message);
        updated.push(toFuelPrice(row));
      }
    }
    return updated;
  }
}

export const fuelPriceService: IFuelPriceService = new SupabaseFuelPriceService();
