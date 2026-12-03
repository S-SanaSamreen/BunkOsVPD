from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from auth_utils import get_current_user
from database import supabase

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _serialize_notification(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "type": row["type"],
        "title": row["title"],
        "message": row["message"],
        "severity": row.get("severity") or "INFO",
        "status": row.get("status") or "UNREAD",
        "createdAt": row.get("created_at"),
        "readAt": row.get("read_at"),
        "stationId": row.get("station_id"),
        "recipientRoles": row.get("recipient_roles") or [],
        "actionUrl": row.get("action_url"),
    }


@router.get("")
def get_notifications(
    stationId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    severity: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("notifications").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if severity and severity != "ALL":
        query = query.eq("severity", severity)

    rows = query.order("created_at", desc=True).execute().data or []
    return [_serialize_notification(r) for r in rows]


@router.get("/unread-count")
def get_unread_count(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("notifications").select("id").eq("status", "UNREAD")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.execute().data or []
    return {"unreadCount": len(rows)}


@router.patch("/read-all")
def mark_all_as_read(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    query = supabase.table("notifications").update({"status": "READ", "read_at": now_iso}).eq("status", "UNREAD")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    query.execute()
    return {"success": True}


@router.patch("/{notification_id}/read")
def mark_as_read(
    notification_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    supabase.table("notifications").update({"status": "READ", "read_at": now_iso}).eq("id", notification_id).execute()
    return {"success": True}


@router.get("/{notification_id}")
def get_notification_by_id(
    notification_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("notifications").select("*").eq("id", notification_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return _serialize_notification(rows[0])
