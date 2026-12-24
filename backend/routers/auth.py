import re
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status

from auth_utils import (
    JWT_EXPIRE_SECONDS,
    REFRESH_EXPIRE_SECONDS,
    ROLE_LANDING_ROUTES,
    create_jwt,
    decode_jwt,
    extract_bearer_token,
    get_current_user,
    serialize_auth_user,
    verify_password,
)
from cache import cache_get, cache_set
from database import supabase

router = APIRouter(prefix="/auth", tags=["auth"])


def _resolve_station_name(user_row: Dict[str, Any]) -> Optional[str]:
    assigned = user_row.get("assigned_stations") or user_row.get("station_ids") or []
    if not assigned:
        return None
    station_id = assigned[0]
    cache_key = f"station_name:{station_id}"
    cached = cache_get(cache_key)
    if cached is not None:
        return cached or None
    res = supabase.table("stations").select("name").eq("id", station_id).limit(1).execute()
    rows = res.data or []
    name = rows[0]["name"] if rows else ""
    cache_set(cache_key, name, ttl_seconds=300)
    return name or None


def _build_token_bundle(user_row: Dict[str, Any], expires_in: int = JWT_EXPIRE_SECONDS) -> Dict[str, Any]:
    now_ts = int(datetime.now(timezone.utc).timestamp())
    claims = {
        "sub": user_row["id"],
        "email": user_row["email"],
        "role": user_row["role"],
        "dealerId": user_row.get("dealer_id") or "dealer-01",
    }
    access_token = create_jwt({**claims, "type": "access"}, expires_in=expires_in)
    refresh_token = create_jwt({**claims, "type": "refresh"}, expires_in=REFRESH_EXPIRE_SECONDS)
    expires_at = datetime.fromtimestamp(now_ts + expires_in, tz=timezone.utc).isoformat()
    return {
        "accessToken": access_token,
        "refreshToken": refresh_token,
        "tokenType": "Bearer",
        "expiresIn": expires_in,
        "expiresAt": expires_at,
    }


def _find_user_by_identifier(identifier: str) -> Optional[Dict[str, Any]]:
    ident = identifier.strip().lower()
    if not ident:
        return None

    if "@" in ident:
        rows = supabase.table("users").select("*").ilike("email", ident).limit(1).execute().data or []
        return rows[0] if rows else None

    rows = supabase.table("users").select("*").eq("phone", identifier.strip()).limit(1).execute().data or []
    if rows:
        return rows[0]

    rows = supabase.table("users").select("*").ilike("email", f"{ident}%").limit(1).execute().data or []
    return rows[0] if rows else None


def _update_last_active(user_id: str, now_iso: str) -> None:
    try:
        supabase.table("users").update({"last_active_at": now_iso, "updated_at": now_iso}).eq("id", user_id).execute()
    except Exception:
        pass


@router.post("/login")
def login(body: Dict[str, Any], background_tasks: BackgroundTasks):
    identifier = str(body.get("identifier") or "")
    password = str(body.get("password") or "")
    remember_me = bool(body.get("rememberMe", False))

    user_row = _find_user_by_identifier(identifier)
    if not user_row or not verify_password(password, user_row.get("password_hash") or ""):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password. Please check your credentials.",
        )

    if user_row.get("status") != "Active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is currently inactive. Contact your Station Dealer or Administrator.",
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    background_tasks.add_task(_update_last_active, user_row["id"], now_iso)
    user_row["last_active_at"] = now_iso

    station_name = _resolve_station_name(user_row)
    user_payload = serialize_auth_user(user_row, station_name=station_name)
    token_ttl = REFRESH_EXPIRE_SECONDS if remember_me else JWT_EXPIRE_SECONDS
    tokens = _build_token_bundle(user_row, expires_in=token_ttl)

    return {
        "user": user_payload,
        "tokens": tokens,
        "landingRoute": ROLE_LANDING_ROUTES.get(user_row["role"], "/"),
        "message": f"Welcome back, {user_payload['fullName']}!",
    }


@router.get("/me")
def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    station_name = _resolve_station_name(current_user)
    return serialize_auth_user(current_user, station_name=station_name)


@router.post("/refresh")
def refresh_session(request: Request, body: Optional[Dict[str, Any]] = None):
    token = None
    if body and body.get("refreshToken"):
        token = str(body["refreshToken"]).strip()
    if not token:
        token = extract_bearer_token(request)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token required.")

    payload = decode_jwt(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload.")

    res = supabase.table("users").select("*").eq("id", user_id).limit(1).execute()
    rows = res.data or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")

    user_row = rows[0]
    if user_row.get("status") != "Active":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive.")

    station_name = _resolve_station_name(user_row)
    user_payload = serialize_auth_user(user_row, station_name=station_name)
    tokens = _build_token_bundle(user_row)
    return {
        "user": user_payload,
        "tokens": tokens,
        "landingRoute": ROLE_LANDING_ROUTES.get(user_row["role"], "/"),
    }


@router.post("/logout")
def logout():
    return {"success": True, "message": "Logged out successfully."}


@router.post("/forgot-password")
def forgot_password(body: Dict[str, Any]):
    email = str(body.get("email") or "").strip().lower()
    if not email or not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid email address.",
        )

    return {
        "success": True,
        "message": f"If an active BunkOS account exists for {email}, a password reset verification link has been sent.",
    }
