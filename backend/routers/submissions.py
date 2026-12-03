from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/submissions", tags=["submissions"])


def _serialize_submission(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "type": row["type"],
        "stationId": row["station_id"],
        "name": row["name"],
        "phone": row["phone"],
        "message": row["message"],
        "rating": row.get("rating"),
        "submittedAt": row.get("submitted_at"),
        "status": row.get("status") or "new",
    }


@router.get("")
def get_submissions(
    stationId: Optional[str] = Query(default=None),
    submission_type: Optional[str] = Query(default=None, alias="type"),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("customer_submissions").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if submission_type and submission_type != "ALL":
        query = query.eq("type", submission_type)

    rows = query.order("submitted_at", desc=True).execute().data or []
    return [_serialize_submission(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def add_submission(body: Dict[str, Any]):
    # Public QR customer endpoint (unauthenticated customers scanning forecourt QR codes)
    name = str(body.get("name") or "").strip()
    phone = str(body.get("phone") or "").strip()
    message = str(body.get("message") or "").strip()
    sub_type = str(body.get("type") or "feedback").strip().lower()
    station_id = str(body.get("stationId") or "stn-01").strip()

    if not name or not phone or not message:
        raise HTTPException(status_code=400, detail="Name, phone, and message are required.")
    if sub_type not in {"complaint", "feedback"}:
        raise HTTPException(status_code=400, detail="Submission type must be complaint or feedback.")

    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": f"sub-{ts}",
        "type": sub_type,
        "station_id": station_id,
        "name": name,
        "phone": phone,
        "message": message,
        "rating": body.get("rating"),
        "submitted_at": now_iso,
        "status": "new",
    }
    inserted = supabase.table("customer_submissions").insert(row).execute().data
    return _serialize_submission(inserted[0])


@router.patch("/{submission_id}/review")
def mark_reviewed(
    submission_id: str,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("customer_submissions").select("id").eq("id", submission_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Submission not found.")

    updated = (
        supabase.table("customer_submissions")
        .update({"status": "reviewed"})
        .eq("id", submission_id)
        .execute()
        .data[0]
    )
    return _serialize_submission(updated)
