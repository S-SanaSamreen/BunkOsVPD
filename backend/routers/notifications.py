import os
import smtplib
from email.message import EmailMessage
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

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


def _matches_user_role(row: Dict[str, Any], user_role: Optional[str]) -> bool:
    roles = row.get("recipient_roles") or []
    if not roles or not user_role:
        return True
    return user_role in roles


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

    rows = query.order("created_at", desc=True).limit(50).execute().data or []
    user_role = _user.get("role")
    return [_serialize_notification(r) for r in rows if _matches_user_role(r, user_role)]


@router.get("/unread-count")
def get_unread_count(
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("notifications").select("id, recipient_roles").eq("status", "UNREAD")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.execute().data or []
    user_role = _user.get("role")
    return {"unreadCount": sum(1 for r in rows if _matches_user_role(r, user_role))}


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
