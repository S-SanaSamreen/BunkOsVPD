from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/settings", tags=["settings"])

DEFAULT_NOTIFICATION_PREFS = {
    "shiftVerification": True,
    "varianceAlerts": True,
    "lowStock": True,
    "deliveryDiscrepancies": True,
    "creditOverdue": False,
    "complianceExpiry": True,
    "maintenanceAlerts": True,
    "reconciliationPending": True,
}


def _serialize_user_settings(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "userId": row["user_id"],
        "displayName": row["display_name"],
        "email": row["email"],
        "phone": row.get("phone"),
        "role": row["role"],
        "timezone": row.get("timezone") or "Asia/Kolkata",
        "language": row.get("language") or "English",
        "notificationPreferences": row.get("notification_preferences") or DEFAULT_NOTIFICATION_PREFS,
    }


def _serialize_org_settings(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "dealerId": row["dealer_id"],
        "organizationName": row["organization_name"],
        "contactEmail": row.get("contact_email"),
        "contactPhone": row.get("contact_phone"),
        "timezone": row.get("timezone") or "Asia/Kolkata",
        "defaultDateFormat": row.get("default_date_format") or "DD-MM-YYYY",
        "defaultCurrency": row.get("default_currency") or "INR",
    }


def _serialize_station_settings(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "stationId": row["station_id"],
        "stationName": row["station_name"],
        "stationCode": row["station_code"],
        "operatingStatus": row.get("operating_status") or "Active",
        "timezone": row.get("timezone") or "Asia/Kolkata",
        "contactEmail": row.get("contact_email"),
        "contactPhone": row.get("contact_phone"),
    }


@router.get("/user/{user_id}")
def get_user_settings(
    user_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("user_settings").select("*").eq("user_id", user_id).limit(1).execute().data or []
    if rows:
        return _serialize_user_settings(rows[0])

    user_rows = supabase.table("users").select("*").eq("id", user_id).limit(1).execute().data or []
    src = user_rows[0] if user_rows else current_user
    return {
        "userId": user_id,
        "displayName": src.get("full_name") or src.get("name") or "User",
        "email": src.get("email") or "",
        "phone": src.get("phone") or "",
        "role": src.get("role") or "PUMP_OPERATOR",
        "timezone": "Asia/Kolkata",
        "language": "English",
        "notificationPreferences": DEFAULT_NOTIFICATION_PREFS,
    }


@router.put("/user/{user_id}")
def update_user_settings(
    user_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    user_rows = supabase.table("users").select("*").eq("id", user_id).limit(1).execute().data or []
    src = user_rows[0] if user_rows else current_user
    now_iso = datetime.now(timezone.utc).isoformat()
    row = {
        "user_id": user_id,
        "display_name": body.get("displayName") or src.get("full_name") or "User",
        "email": src.get("email") or "",
        "phone": body.get("phone", src.get("phone")),
        "role": src.get("role") or "PUMP_OPERATOR",
        "timezone": body.get("timezone") or "Asia/Kolkata",
        "language": body.get("language") or "English",
        "notification_preferences": body.get("notificationPreferences") or DEFAULT_NOTIFICATION_PREFS,
        "updated_at": now_iso,
    }
    res = supabase.table("user_settings").upsert(row, on_conflict="user_id").execute().data
    return _serialize_user_settings(res[0])


@router.get("/organization/{dealer_id}")
def get_organization_settings(
    dealer_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("organization_settings").select("*").eq("dealer_id", dealer_id).limit(1).execute().data or []
    if rows:
        return _serialize_org_settings(rows[0])

    orgs = supabase.table("organizations").select("*").eq("id", dealer_id).limit(1).execute().data or []
    if orgs:
        org = orgs[0]
        return {
            "dealerId": dealer_id,
            "organizationName": org["name"],
            "contactEmail": org.get("email"),
            "contactPhone": org.get("phone"),
            "timezone": org.get("timezone") or "Asia/Kolkata",
            "defaultDateFormat": "DD-MM-YYYY",
            "defaultCurrency": "INR",
        }
    return {
        "dealerId": dealer_id,
        "organizationName": "Highway Super Fuels Group",
        "contactEmail": "dealer@highwayfuels.com",
        "contactPhone": "+91 98765 43210",
        "timezone": "Asia/Kolkata",
        "defaultDateFormat": "DD-MM-YYYY",
        "defaultCurrency": "INR",
    }


@router.put("/organization/{dealer_id}")
def update_organization_settings(
    dealer_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    row = {
        "dealer_id": dealer_id,
        "organization_name": body.get("organizationName") or "Highway Super Fuels Group",
        "contact_email": body.get("contactEmail"),
        "contact_phone": body.get("contactPhone"),
        "timezone": body.get("timezone") or "Asia/Kolkata",
        "default_date_format": body.get("defaultDateFormat") or "DD-MM-YYYY",
        "default_currency": body.get("defaultCurrency") or "INR",
        "updated_at": now_iso,
    }
    res = supabase.table("organization_settings").upsert(row, on_conflict="dealer_id").execute().data
    return _serialize_org_settings(res[0])


@router.get("/station/{station_id}")
def get_station_settings(
    station_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("station_settings").select("*").eq("station_id", station_id).limit(1).execute().data or []
    if rows:
        return _serialize_station_settings(rows[0])

    stations = supabase.table("stations").select("*").eq("id", station_id).limit(1).execute().data or []
    if not stations:
        raise HTTPException(status_code=404, detail="Station not found.")
    st = stations[0]
    return {
        "stationId": station_id,
        "stationName": st["name"],
        "stationCode": st["code"],
        "operatingStatus": "Active" if st.get("status") == "Active" else "Inactive",
        "timezone": st.get("timezone") or "Asia/Kolkata",
        "contactEmail": st.get("email"),
        "contactPhone": st.get("phone"),
    }


@router.put("/station/{station_id}")
def update_station_settings(
    station_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    stations = supabase.table("stations").select("*").eq("id", station_id).limit(1).execute().data or []
    if not stations:
        raise HTTPException(status_code=404, detail="Station not found.")
    st = stations[0]
    now_iso = datetime.now(timezone.utc).isoformat()
    row = {
        "station_id": station_id,
        "station_name": st["name"],
        "station_code": st["code"],
        "operating_status": body.get("operatingStatus") or st.get("status") or "Active",
        "timezone": body.get("timezone") or st.get("timezone") or "Asia/Kolkata",
        "contact_email": body.get("contactEmail", st.get("email")),
        "contact_phone": body.get("contactPhone", st.get("phone")),
        "updated_at": now_iso,
    }
    res = supabase.table("station_settings").upsert(row, on_conflict="station_id").execute().data
    return _serialize_station_settings(res[0])
