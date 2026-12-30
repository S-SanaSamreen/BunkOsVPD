from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/fuel-dispensing", tags=["fuel-dispensing"])


def _serialize_record(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "shiftId": row["shift_id"],
        "dispenserId": row["dispenser_id"],
        "nozzleId": row["nozzle_id"],
        "fuelType": row["fuel_type"],
        "openingMeterReadingId": row.get("opening_meter_reading_id"),
        "closingMeterReadingId": row.get("closing_meter_reading_id"),
        "openingReadingValue": float(row["opening_reading_value"]) if row.get("opening_reading_value") is not None else None,
        "closingReadingValue": float(row["closing_reading_value"]) if row.get("closing_reading_value") is not None else None,
        "dispensedQuantity": float(row["dispensed_quantity"]) if row.get("dispensed_quantity") is not None else None,
        "unit": row.get("unit") or "Litres",
        "ratePerUnit": float(row["rate_per_unit"]) if row.get("rate_per_unit") is not None else None,
        "grossAmount": float(row["gross_amount"]) if row.get("gross_amount") is not None else None,
        "recordedBy": row["recorded_by"],
        "recordedAt": row.get("recorded_at"),
        "status": row.get("status") or "Draft",
        "reviewedBy": row.get("reviewed_by"),
        "reviewedAt": row.get("reviewed_at"),
        "notes": row.get("notes"),
        "reviewNotes": row.get("review_notes"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _resolve_fuel_type(fuel_type_id: str) -> Dict[str, Any]:
    rows = supabase.table("fuel_types").select("*").eq("id", fuel_type_id).limit(1).execute().data or []
    if not rows:
        return {"id": fuel_type_id, "name": "MS (Petrol)", "code": "MS", "badgeVariant": "petrol"}
    ft = rows[0]
    return {
        "id": ft["id"],
        "name": ft["name"],
        "code": ft["code"],
        "badgeVariant": ft.get("badge_variant") or "petrol",
    }


@router.get("")
def get_records(
    stationId: Optional[str] = Query(default=None),
    shiftId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    fuelTypeId: Optional[str] = Query(default=None),
    dispenserId: Optional[str] = Query(default=None),
    nozzleId: Optional[str] = Query(default=None),
    attendantId: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("fuel_dispensing_records").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if shiftId and shiftId != "ALL":
        query = query.eq("shift_id", shiftId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if dispenserId and dispenserId != "ALL":
        query = query.eq("dispenser_id", dispenserId)
    if nozzleId and nozzleId != "ALL":
        query = query.eq("nozzle_id", nozzleId)
    if attendantId and attendantId != "ALL":
        query = query.eq("recorded_by", attendantId)

    rows = query.order("recorded_at", desc=True).execute().data or []
    items = [_serialize_record(r) for r in rows]

    if fuelTypeId and fuelTypeId != "ALL":
        items = [r for r in items if (r.get("fuelType") or {}).get("id") == fuelTypeId]
    if date and date.strip():
        items = [r for r in items if (r.get("recordedAt") or "").startswith(date.strip())]
    if search and search.strip():
        q = search.strip().lower()
        items = [
            r
            for r in items
            if q in r["shiftId"].lower()
            or q in r["nozzleId"].lower()
            or q in r["dispenserId"].lower()
            or q in ((r.get("fuelType") or {}).get("name") or "").lower()
            or q in ((r.get("fuelType") or {}).get("code") or "").lower()
            or q in (r.get("notes") or "").lower()
            or q in (r.get("reviewNotes") or "").lower()
        ]
    return items


@router.get("/summary")
@cached_read(5)
def get_summary(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("fuel_dispensing_records").select("status, dispensed_quantity")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.execute().data or []

    return {
        "totalRecords": len(rows),
        "submitted": sum(1 for r in rows if r.get("status") == "Submitted"),
        "underReview": sum(1 for r in rows if r.get("status") == "Under Review"),
        "reviewed": sum(1 for r in rows if r.get("status") == "Reviewed"),
        "draft": sum(1 for r in rows if r.get("status") == "Draft"),
        "totalDispensedVolume": sum(float(r.get("dispensed_quantity") or 0) for r in rows),
    }


@router.get("/shift/{shift_id}")
def get_shift_records(
    shift_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    return [_serialize_record(r) for r in rows]


@router.get("/{record_id}")
def get_record_by_id(
    record_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_dispensing_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Fuel dispensing record not found.")
    return _serialize_record(rows[0])


@router.post("")
def create_or_update_record(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    station_id = body.get("stationId")
    shift_id = body.get("shiftId")
    dispenser_id = body.get("dispenserId")
    nozzle_id = body.get("nozzleId")

    if not station_id or not shift_id or not dispenser_id or not nozzle_id:
        raise HTTPException(status_code=400, detail="Station, shift, dispenser, and nozzle selections are required.")

    opening = body.get("openingReadingValue")
    closing = body.get("closingReadingValue")
    qty = body.get("dispensedQuantity")
    if qty is None and opening is not None and closing is not None:
        qty = float(closing) - float(opening)
    if qty is not None and float(qty) < 0:
        raise HTTPException(status_code=400, detail="Dispensed quantity cannot be negative.")

    rate = float(body.get("ratePerUnit") or 96.72)
    gross = round(float(qty) * rate, 2) if qty is not None else None
    fuel_type = _resolve_fuel_type(str(body.get("fuelTypeId") or "ft-ms"))
    now_iso = datetime.now(timezone.utc).isoformat()
    recorded_by = body.get("recordedBy") or current_user["id"]

    existing = (
        supabase.table("fuel_dispensing_records")
        .select("*")
        .eq("shift_id", shift_id)
        .eq("nozzle_id", nozzle_id)
        .limit(1)
        .execute()
        .data
        or []
    )

    if existing:
        row = existing[0]
        updates = {
            "opening_reading_value": opening,
            "closing_reading_value": closing,
            "dispensed_quantity": qty,
            "unit": body.get("unit") or row.get("unit") or "Litres",
            "rate_per_unit": rate,
            "gross_amount": gross,
            "status": body.get("status") or row.get("status") or "Draft",
            "notes": body.get("notes") if body.get("notes") is not None else row.get("notes"),
            "recorded_by": recorded_by,
            "recorded_at": now_iso,
            "updated_at": now_iso,
        }
        updated = supabase.table("fuel_dispensing_records").update(updates).eq("id", row["id"]).execute().data
        return _serialize_record(updated[0])

    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    new_row = {
        "id": f"fdr-{ts}",
        "station_id": station_id,
        "shift_id": shift_id,
        "dispenser_id": dispenser_id,
        "nozzle_id": nozzle_id,
        "fuel_type": fuel_type,
        "opening_reading_value": opening,
        "closing_reading_value": closing,
        "dispensed_quantity": qty,
        "unit": body.get("unit") or "Litres",
        "rate_per_unit": rate,
        "gross_amount": gross,
        "recorded_by": recorded_by,
        "recorded_at": now_iso,
        "status": body.get("status") or "Draft",
        "notes": body.get("notes"),
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("fuel_dispensing_records").insert(new_row).execute().data
    return _serialize_record(inserted[0])


@router.patch("/shift/{shift_id}/submit")
def submit_shift_records(
    shift_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="No fuel dispensing records found for this shift.")

    now_iso = datetime.now(timezone.utc).isoformat()
    for r in rows:
        if r.get("status") == "Draft":
            supabase.table("fuel_dispensing_records").update({"status": "Submitted", "updated_at": now_iso}).eq("id", r["id"]).execute()

    refreshed = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    return [_serialize_record(r) for r in refreshed]


@router.patch("/shift/{shift_id}/begin-review")
def begin_review(
    shift_id: str,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="No records found for shift.")

    now_iso = datetime.now(timezone.utc).isoformat()
    for r in rows:
        if r.get("status") == "Submitted":
            supabase.table("fuel_dispensing_records").update({"status": "Under Review", "updated_at": now_iso}).eq("id", r["id"]).execute()

    refreshed = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    return [_serialize_record(r) for r in refreshed]


@router.patch("/shift/{shift_id}/review")
def review_shift_records(
    shift_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="No records found for shift.")

    now_iso = datetime.now(timezone.utc).isoformat()
    reviewed_by = body.get("reviewedBy") or current_user["id"]
    updates: Dict[str, Any] = {
        "status": "Reviewed",
        "reviewed_by": reviewed_by,
        "reviewed_at": now_iso,
        "updated_at": now_iso,
    }
    if body.get("reviewNotes"):
        updates["review_notes"] = body["reviewNotes"]

    supabase.table("fuel_dispensing_records").update(updates).eq("shift_id", shift_id).execute()
    refreshed = supabase.table("fuel_dispensing_records").select("*").eq("shift_id", shift_id).execute().data or []
    return [_serialize_record(r) for r in refreshed]
