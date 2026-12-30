import os
import smtplib
from email.message import EmailMessage
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from auth_utils import get_authorized_station_ids, get_current_user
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


def _send_email_if_configured(recipients: List[str], subject: str, body: str) -> None:
    """Send email via SMTP when SMTP_HOST/SMTP_USER/SMTP_PASS are set; ignore errors."""
    host = os.getenv("SMTP_HOST")
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASS")
    if not (host and user and password and recipients):
        return
    try:
        port = int(os.getenv("SMTP_PORT", "587"))
        sender = os.getenv("SMTP_FROM") or user
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = sender
        msg["To"] = ", ".join(recipients)
        msg.set_content(body)
        with smtplib.SMTP(host, port, timeout=5) as server:
            server.starttls()
            server.login(user, password)
            server.send_message(msg)
    except Exception:
        pass


def create_notification(
    notif_type: str,
    title: str,
    message: str,
    station_id: Optional[str],
    recipient_roles: List[str],
    severity: str = "INFO",
    action_url: Optional[str] = None,
    user_ids: Optional[List[str]] = None,
) -> None:
    """Insert an in-app notification in Supabase and send email if SMTP is configured."""
    try:
        now_iso = datetime.now(timezone.utc).isoformat()
        ts = int(datetime.now(timezone.utc).timestamp() * 1000)
        supabase.table("notifications").insert({
            "id": f"notif-{ts}",
            "type": notif_type,
            "title": title,
            "message": message,
            "severity": severity,
            "status": "UNREAD",
            "station_id": station_id,
            "recipient_roles": recipient_roles,
            "action_url": action_url,
            "created_at": now_iso,
        }).execute()

        # Resolve recipient emails for SMTP delivery (if configured)
        if os.getenv("SMTP_HOST"):
            q = supabase.table("users").select("email, role, id, assigned_stations").eq("status", "Active")
            users = q.execute().data or []
            emails: List[str] = []
            for u in users:
                if user_ids and u["id"] not in user_ids:
                    continue
                if recipient_roles and u.get("role") not in recipient_roles:
                    continue
                assigned = u.get("assigned_stations") or []
                if station_id and assigned and station_id not in assigned:
                    continue
                if u.get("email"):
                    emails.append(u["email"])
            if emails:
                _send_email_if_configured(emails, f"[BunkOS] {title}", message)
    except Exception:
        pass


def _scoped_query(user: Dict[str, Any], station_id: Optional[str] = None):
    """Restrict all notification reads and updates to the user's role and stations."""
    allowed = get_authorized_station_ids(user)
    if station_id and station_id != "ALL" and allowed is not None and station_id not in allowed:
        raise HTTPException(status_code=403, detail="Station access denied.")
    if not user.get("created_at"):
        return None
    query = (
        supabase.table("notifications")
        .select("*,notification_reads(read_at)")
        .eq("notification_reads.user_id", user["id"])
        .contains("recipient_roles", [user["role"]])
        .gt("created_at", user["created_at"])
        .not_.in_("id", ["notif-01", "notif-02", "notif-03"])
    )
    if station_id and station_id != "ALL":
        return query.eq("station_id", station_id)
    if allowed is not None:
        if not allowed:
            return None
        query = query.in_("station_id", sorted(allowed))
    return query


def _personalize(row: dict) -> dict:
    # A left join keeps unread notifications. Never inherit the old shared status.
    receipts = row.get("notification_reads") or []
    return {
        **row,
        "status": "READ" if receipts else "UNREAD",
        "read_at": receipts[0]["read_at"] if receipts else None,
    }


def visible_notifications(user: dict, station_id: Optional[str] = None, limit: Optional[int] = None):
    query = _scoped_query(user, station_id)
    if query is None:
        return []
    query = query.order("created_at", desc=True).order("id")
    rows = []
    page = min(limit or 500, 500)
    while True:
        batch = query.range(len(rows), len(rows) + page - 1).execute().data or []
        rows.extend(_personalize(row) for row in batch)
        if len(batch) < page or (limit and len(rows) >= limit):
            return rows[:limit]


def _record_reads(user: dict, ids: list[str]) -> None:
    if ids:
        supabase.table("notification_reads").upsert(
            [{"user_id": user["id"], "notification_id": nid} for nid in ids],
            on_conflict="user_id,notification_id", ignore_duplicates=True,
        ).execute()


@router.get("")
def get_notifications(
    stationId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    severity: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    rows = visible_notifications(user, stationId)
    return [
        _serialize_notification(row) for row in rows
        if (not status_filter or status_filter == "ALL" or row.get("status") == status_filter)
        and (not severity or severity == "ALL" or row.get("severity") == severity)
    ]


@router.get("/unread-count")
def get_unread_count(
    stationId: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    return {"unreadCount": sum(row.get("status") == "UNREAD" for row in visible_notifications(user, stationId))}


@router.patch("/read-all")
def mark_all_as_read(
    stationId: Optional[str] = Query(default=None),
    user: Dict[str, Any] = Depends(get_current_user),
):
    ids = [row["id"] for row in visible_notifications(user, stationId) if row.get("status") == "UNREAD"]
    _record_reads(user, ids)
    return {"success": True}


def _visible_notification(notification_id: str, user: Dict[str, Any]):
    query = _scoped_query(user)
    rows = query.eq("id", notification_id).limit(1).execute().data or [] if query is not None else []
    if not rows:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return _personalize(rows[0])


@router.patch("/{notification_id}/read")
def mark_as_read(notification_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    _visible_notification(notification_id, user)
    _record_reads(user, [notification_id])
    return {"success": True}


@router.get("/{notification_id}")
def get_notification_by_id(notification_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    return _serialize_notification(_visible_notification(notification_id, user))
