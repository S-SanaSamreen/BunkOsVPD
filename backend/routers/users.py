import re
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import (
    ROLE_PERMISSIONS,
    get_current_user,
    get_plane_for_role,
    hash_password,
    require_roles,
)
from database import supabase

router = APIRouter(prefix="/users", tags=["users"])


def _serialize_managed_user(row: Dict[str, Any]) -> Dict[str, Any]:
    station_ids = row.get("station_ids") or row.get("assigned_stations") or []
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "name": row.get("name") or row.get("full_name") or "",
        "fullName": row.get("full_name") or row.get("name") or "",
        "email": row.get("email") or "",
        "phone": row.get("phone") or "",
        "role": row.get("role") or "PUMP_OPERATOR",
        "status": row.get("status") or "Active",
        "stationIds": station_ids,
        "avatarUrl": row.get("avatar_url"),
        "lastActiveAt": row.get("last_active_at"),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _validate_user_payload(body: Dict[str, Any]) -> None:
    name = str(body.get("name") or body.get("fullName") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Full name is required.")

    email = str(body.get("email") or "").strip().lower()
    if not email or not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        raise HTTPException(status_code=400, detail="A valid email address is required.")

    phone = str(body.get("phone") or "").strip()
    if len(phone) < 7:
        raise HTTPException(status_code=400, detail="A valid phone number is required.")

    role = str(body.get("role") or "PUMP_OPERATOR")
    station_ids = body.get("stationIds") or []
    if role in {"STATION_MANAGER", "PUMP_OPERATOR"} and len(station_ids) == 0:
        raise HTTPException(
            status_code=400,
            detail="At least one fuel station must be assigned for Station Managers and Pump Attendants.",
        )


@router.get("")
def get_users(
    dealerId: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("users").select("*")
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    if role and role != "ALL":
        query = query.eq("role", role)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)

    rows = query.order("created_at", desc=True).execute().data or []

    if stationId and stationId != "ALL":
        rows = [
            r
            for r in rows
            if stationId in (r.get("station_ids") or r.get("assigned_stations") or [])
        ]

    if search and search.strip():
        q = search.strip().lower()
        rows = [
            r
            for r in rows
            if q in (r.get("name") or "").lower()
            or q in (r.get("full_name") or "").lower()
            or q in (r.get("email") or "").lower()
            or q in (r.get("phone") or "").lower()
        ]

    return [_serialize_managed_user(r) for r in rows]


@router.get("/summary")
def get_user_summary(
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("users").select("role, status, dealer_id")
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.execute().data or []

    return {
        "totalUsers": len(rows),
        "activeUsers": sum(1 for r in rows if r.get("status") == "Active"),
        "stationManagers": sum(1 for r in rows if r.get("role") == "STATION_MANAGER"),
        "pumpAttendants": sum(1 for r in rows if r.get("role") == "PUMP_OPERATOR"),
    }


@router.get("/{user_id}")
def get_user_by_id(
    user_id: str,
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("users").select("*").eq("id", user_id)
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="User not found")
    return _serialize_managed_user(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_user(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    _validate_user_payload(body)

    email = str(body["email"]).strip().lower()
    existing = supabase.table("users").select("id").ilike("email", email).execute().data or []
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f'A user with email "{body["email"]}" already exists in this organization.',
        )

    role = str(body.get("role") or "PUMP_OPERATOR")
    name = str(body.get("name") or body.get("fullName")).strip()
    station_ids = list(body.get("stationIds") or [])
    dealer_id = body.get("dealerId") or current_user.get("dealer_id") or "dealer-01"
    raw_password = str(body.get("password") or "password123")
    now = datetime.now(timezone.utc).isoformat()
    new_id = f"usr-{int(datetime.now(timezone.utc).timestamp() * 1000)}"

    row = {
        "id": new_id,
        "dealer_id": dealer_id,
        "name": name,
        "full_name": name,
        "email": email,
        "phone": str(body["phone"]).strip(),
        "password_hash": hash_password(raw_password),
        "role": role,
        "plane": get_plane_for_role(role),
        "status": body.get("status") or "Active",
        "station_ids": station_ids,
        "assigned_stations": station_ids,
        "permissions": ROLE_PERMISSIONS.get(role, []),
        # Database time matches the notification creation clock.
        "updated_at": now,
    }
    inserted = supabase.table("users").insert(row).execute().data
    return _serialize_managed_user(inserted[0])


@router.put("/{user_id}")
def update_user(
    user_id: str,
    body: Dict[str, Any],
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("users").select("*").eq("id", user_id)
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'User with ID "{user_id}" not found.')
    current = rows[0]

    _validate_user_payload(body)

    email = str(body["email"]).strip().lower()
    conflict = (
        supabase.table("users")
        .select("id")
        .ilike("email", email)
        .neq("id", user_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(
            status_code=409,
            detail=f'Email "{body["email"]}" is already in use by another user in this organization.',
        )

    role = str(body.get("role") or current["role"])
    name = str(body.get("name") or body.get("fullName") or current["name"]).strip()
    station_ids = list(body.get("stationIds") or [])
    now = datetime.now(timezone.utc).isoformat()

    updates = {
        "name": name,
        "full_name": name,
        "email": email,
        "phone": str(body["phone"]).strip(),
        "role": role,
        "plane": get_plane_for_role(role),
        "station_ids": station_ids,
        "assigned_stations": station_ids,
        "permissions": ROLE_PERMISSIONS.get(role, []),
        "status": body.get("status") or current.get("status", "Active"),
        "updated_at": now,
    }
    if body.get("password"):
        updates["password_hash"] = hash_password(str(body["password"]))

    updated = supabase.table("users").update(updates).eq("id", user_id).execute().data
    return _serialize_managed_user(updated[0])


@router.patch("/{user_id}/status")
def update_user_status(
    user_id: str,
    body: Dict[str, Any],
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("users").select("id").eq("id", user_id)
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'User with ID "{user_id}" not found.')

    new_status = str(body.get("status") or "Active")
    now = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("users")
        .update({"status": new_status, "updated_at": now})
        .eq("id", user_id)
        .execute()
        .data
    )
    return _serialize_managed_user(updated[0])
