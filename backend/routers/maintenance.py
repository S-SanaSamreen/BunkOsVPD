from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles, resolve_dealer_id
from database import supabase

router = APIRouter(prefix="/maintenance", tags=["maintenance"])


def _serialize_maintenance(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "stationId": row["station_id"],
        "assetType": row["asset_type"],
        "assetId": row.get("asset_id"),
        "assetName": row.get("asset_name"),
        "title": row["title"],
        "description": row.get("description") or "",
        "priority": row.get("priority") or "MEDIUM",
        "status": row.get("status") or "REPORTED",
        "reportedBy": row["reported_by"],
        "reportedAt": row.get("reported_at"),
        "assignedTo": row.get("assigned_to"),
        "assignedAt": row.get("assigned_at"),
        "startedAt": row.get("started_at"),
        "completedAt": row.get("completed_at"),
        "verifiedBy": row.get("verified_by"),
        "verifiedAt": row.get("verified_at"),
        "closedAt": row.get("closed_at"),
        "completionNotes": row.get("completion_notes"),
        "verificationNotes": row.get("verification_notes"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("")
def get_maintenance_records(
    stationId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    assetType: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("maintenance_records").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if priority and priority != "ALL":
        query = query.eq("priority", priority)
    if assetType and assetType != "ALL":
        query = query.eq("asset_type", assetType)

    rows = query.order("reported_at", desc=True).execute().data or []
    items = [_serialize_maintenance(r) for r in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            r
            for r in items
            if q in r["title"].lower()
            or q in r["description"].lower()
            or q in (r.get("assetName") or "").lower()
        ]
    return items


@router.get("/summary")
@cached_read(10)
def get_summary_metrics(
    dealerId: Optional[str] = Query(default=None),
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("maintenance_records").select("status, priority")
    if dealerId:
        query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.execute().data or []

    return {
        "totalOpen": sum(1 for r in rows if r.get("status") not in {"CLOSED", "VERIFIED"}),
        "reported": sum(1 for r in rows if r.get("status") == "REPORTED"),
        "inProgress": sum(1 for r in rows if r.get("status") == "IN_PROGRESS"),
        "pendingVerification": sum(1 for r in rows if r.get("status") == "COMPLETED"),
        "criticalHigh": sum(
            1
            for r in rows
            if r.get("priority") in {"CRITICAL", "HIGH"} and r.get("status") not in {"CLOSED", "VERIFIED"}
        ),
        "completed": sum(1 for r in rows if r.get("status") in {"COMPLETED", "VERIFIED", "CLOSED"}),
    }


@router.get("/{record_id}")
def get_maintenance_by_id(
    record_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Maintenance record not found.")
    return _serialize_maintenance(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_maintenance(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": f"maint-{ts}",
        "dealer_id": body.get("dealerId") or current_user.get("dealer_id") or "dealer-01",
        "station_id": body["stationId"],
        "asset_type": body.get("assetType") or "OTHER",
        "asset_id": body.get("assetId"),
        "asset_name": body.get("assetName"),
        "title": str(body["title"]).strip(),
        "description": str(body.get("description") or "").strip(),
        "priority": body.get("priority") or "MEDIUM",
        "status": "REPORTED",
        "reported_by": body.get("userId") or body.get("reportedBy") or current_user["id"],
        "reported_at": now_iso,
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("maintenance_records").insert(row).execute().data
    return _serialize_maintenance(inserted[0])


@router.patch("/{record_id}/assign")
def assign_maintenance(
    record_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Record not found.")
    if rows[0].get("status") != "REPORTED":
        raise HTTPException(status_code=400, detail="Can only assign REPORTED maintenance.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("maintenance_records")
        .update(
            {
                "status": "ASSIGNED",
                "assigned_to": body["assignedTo"],
                "assigned_at": now_iso,
                "updated_at": now_iso,
            }
        )
        .eq("id", record_id)
        .execute()
        .data[0]
    )
    return _serialize_maintenance(updated)


@router.patch("/{record_id}/start")
def start_maintenance(
    record_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Record not found.")
    if rows[0].get("status") != "ASSIGNED":
        raise HTTPException(status_code=400, detail="Can only start ASSIGNED maintenance.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("maintenance_records")
        .update({"status": "IN_PROGRESS", "started_at": now_iso, "updated_at": now_iso})
        .eq("id", record_id)
        .execute()
        .data[0]
    )
    return _serialize_maintenance(updated)


@router.patch("/{record_id}/complete")
def complete_maintenance(
    record_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Record not found.")
    if rows[0].get("status") != "IN_PROGRESS":
        raise HTTPException(status_code=400, detail="Can only complete IN_PROGRESS maintenance.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("maintenance_records")
        .update(
            {
                "status": "COMPLETED",
                "completed_at": now_iso,
                "completion_notes": body.get("notes") or "",
                "updated_at": now_iso,
            }
        )
        .eq("id", record_id)
        .execute()
        .data[0]
    )
    return _serialize_maintenance(updated)


@router.patch("/{record_id}/verify")
def verify_maintenance(
    record_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Record not found.")
    if rows[0].get("status") != "COMPLETED":
        raise HTTPException(status_code=400, detail="Can only verify COMPLETED maintenance.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("maintenance_records")
        .update(
            {
                "status": "VERIFIED",
                "verified_by": body.get("verifiedBy") or current_user["id"],
                "verified_at": now_iso,
                "verification_notes": body.get("notes") or rows[0].get("verification_notes"),
                "updated_at": now_iso,
            }
        )
        .eq("id", record_id)
        .execute()
        .data[0]
    )
    return _serialize_maintenance(updated)


@router.patch("/{record_id}/return")
def return_to_in_progress(
    record_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Record not found.")
    if rows[0].get("status") != "COMPLETED":
        raise HTTPException(status_code=400, detail="Can only return COMPLETED maintenance to IN_PROGRESS.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("maintenance_records")
        .update(
            {
                "status": "IN_PROGRESS",
                "verification_notes": body.get("notes") or "",
                "updated_at": now_iso,
            }
        )
        .eq("id", record_id)
        .execute()
        .data[0]
    )
    return _serialize_maintenance(updated)


@router.patch("/{record_id}/close")
def close_maintenance(
    record_id: str,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("maintenance_records").select("*").eq("id", record_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Record not found.")
    if rows[0].get("status") != "VERIFIED":
        raise HTTPException(status_code=400, detail="Can only close VERIFIED maintenance.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("maintenance_records")
        .update({"status": "CLOSED", "closed_at": now_iso, "updated_at": now_iso})
        .eq("id", record_id)
        .execute()
        .data[0]
    )
    return _serialize_maintenance(updated)
