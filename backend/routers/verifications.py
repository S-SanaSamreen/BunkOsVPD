from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/verifications", tags=["verifications"])


def _serialize_item(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "shiftId": row["shift_id"],
        "attendantId": row["attendant_id"],
        "attendantName": row["attendant_name"],
        "type": row["type"],
        "submittedAt": row.get("submitted_at"),
        "status": row.get("status") or "PENDING_VERIFICATION",
        "summary": row["summary"],
        "referenceId": row["reference_id"],
        "hasVariance": bool(row.get("has_variance")),
        "varianceSummary": row.get("variance_summary"),
        "notes": row.get("notes"),
        "availableActions": row.get("available_actions") or [],
    }


@router.get("")
def get_verification_queue(
    stationId: Optional[str] = Query(default=None),
    status_filter: Optional[List[str]] = Query(default=None, alias="status"),
    type_filter: Optional[List[str]] = Query(default=None, alias="type"),
    attendantId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("attendant_verifications").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if attendantId and attendantId != "ALL":
        query = query.eq("attendant_id", attendantId)

    rows = query.order("submitted_at", desc=True).execute().data or []
    items = [_serialize_item(r) for r in rows]

    if status_filter:
        items = [i for i in items if i["status"] in status_filter]
    if type_filter:
        items = [i for i in items if i["type"] in type_filter]

    return items


@router.get("/metrics")
def get_metrics(
    stationId: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("attendant_verifications").select("*").eq("station_id", stationId).execute().data or []
    pending = [r for r in rows if r.get("status") == "PENDING_VERIFICATION"]
    return {
        "pendingTotal": len(pending),
        "meterReadings": sum(1 for r in pending if r.get("type") == "METER_READING"),
        "fuelDispensing": sum(1 for r in pending if r.get("type") == "FUEL_DISPENSING"),
        "salesReconciliation": sum(1 for r in pending if r.get("type") == "SALES_RECONCILIATION"),
        "returnedForCorrection": sum(1 for r in rows if r.get("status") == "RETURNED"),
        "variances": sum(1 for r in pending if r.get("has_variance")),
    }


@router.get("/{item_id}")
def get_verification_item(
    item_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("attendant_verifications").select("*").eq("id", item_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Verification item not found.")
    return _serialize_item(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_verification_item(
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(get_current_user),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": body.get("id") or f"ver-{ts}",
        "station_id": body["stationId"],
        "shift_id": body["shiftId"],
        "attendant_id": body["attendantId"],
        "attendant_name": body["attendantName"],
        "type": body["type"],
        "submitted_at": body.get("submittedAt") or now_iso,
        "status": body.get("status") or "PENDING_VERIFICATION",
        "summary": body["summary"],
        "reference_id": body["referenceId"],
        "has_variance": bool(body.get("hasVariance", False)),
        "variance_summary": body.get("varianceSummary"),
        "notes": body.get("notes"),
        "available_actions": body.get("availableActions") or ["VERIFY", "RETURN"],
    }
    inserted = supabase.table("attendant_verifications").insert(row).execute().data
    return _serialize_item(inserted[0])


@router.patch("/{item_id}/verify")
def verify_item(
    item_id: str,
    body: Optional[Dict[str, Any]] = None,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("attendant_verifications").select("*").eq("id", item_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Verification item not found.")

    updates: Dict[str, Any] = {"status": "VERIFIED", "available_actions": []}
    if body and body.get("notes"):
        updates["notes"] = body["notes"]
    updated = supabase.table("attendant_verifications").update(updates).eq("id", item_id).execute().data
    return _serialize_item(updated[0])


@router.patch("/{item_id}/return")
def return_item(
    item_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("attendant_verifications").select("*").eq("id", item_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Verification item not found.")

    reason = str(body.get("reason") or "").strip()
    if not reason:
        raise HTTPException(status_code=400, detail="Return reason is required.")

    updated = (
        supabase.table("attendant_verifications")
        .update({"status": "RETURNED", "available_actions": [], "notes": reason})
        .eq("id", item_id)
        .execute()
        .data[0]
    )
    return _serialize_item(updated)
