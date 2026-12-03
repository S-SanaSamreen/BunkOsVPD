from fastapi import APIRouter
from typing import Optional
from datetime import datetime
from database import supabase

router = APIRouter(prefix="/fuel-prices", tags=["fuel-prices"])


@router.get("")
def get_fuel_prices(stationId: Optional[str] = None):
    query = supabase.table("fuel_prices").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    return query.execute().data or []


@router.get("/revisions")
def get_revisions(stationId: Optional[str] = None):
    query = supabase.table("fuel_price_revisions").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    return query.order("created_at", desc=True).execute().data or []


@router.put("/{price_id}")
def update_fuel_price(price_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    existing = supabase.table("fuel_prices").select("*").eq("id", price_id).single().execute().data
    if not existing:
        return None

    old_price = float(existing["current_price"])
    new_price = float(body["newPrice"])
    change = new_price - old_price

    supabase.table("fuel_prices").update({
        "previous_price": old_price,
        "current_price": new_price,
        "price_change": change,
        "effective_from": body.get("effectiveFrom", now),
        "updated_by": body["updatedBy"],
        "updated_by_name": body["updatedByName"],
        "reference_note": body.get("referenceNote"),
        "updated_at": now,
    }).eq("id", price_id).execute()

    revision = {
        "id": f"fpr-{int(datetime.utcnow().timestamp() * 1000)}",
        "station_id": existing["station_id"],
        "fuel_type": existing["fuel_type"],
        "unit": existing["unit"],
        "old_price": old_price,
        "new_price": new_price,
        "change_amount": change,
        "change_percent": round((change / old_price) * 100, 2) if old_price else 0,
        "effective_from": body.get("effectiveFrom", now),
        "updated_by": body["updatedBy"],
        "updated_by_name": body["updatedByName"],
        "reason": body.get("reason", "Price update"),
        "created_at": now,
    }
    supabase.table("fuel_price_revisions").insert(revision).execute()

    return supabase.table("fuel_prices").select("*").eq("id", price_id).single().execute().data
