from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles, get_authorized_station_ids, require_station_access
from database import supabase

router = APIRouter(prefix="/tanks", tags=["tanks"])


def _serialize_fuel_type(ft: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": ft["id"],
        "name": ft["name"],
        "code": ft["code"],
        "badgeVariant": ft.get("badgeVariant") or ft.get("badge_variant") or "petrol",
    }


def _serialize_tank(row: Dict[str, Any]) -> Dict[str, Any]:
    ft = row.get("fuel_type") or {}
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "tankNumber": row["tank_number"],
        "name": row["name"],
        "capacity": float(row.get("capacity") or 0),
        "fuelType": _serialize_fuel_type(ft) if ft else None,
        "operatingStatus": row.get("operating_status") or "Open",
        "status": row.get("status") or "Active",
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def _sync_station_tank_count(station_id: str) -> None:
    rows = supabase.table("tanks").select("id").eq("station_id", station_id).execute().data or []
    supabase.table("stations").update(
        {"tank_count": len(rows), "updated_at": datetime.now(timezone.utc).isoformat()}
    ).eq("id", station_id).execute()


def _resolve_fuel_type(fuel_type_id: str) -> Dict[str, Any]:
    rows = supabase.table("fuel_types").select("*").eq("id", fuel_type_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Fuel type with ID "{fuel_type_id}" not found.')
    return _serialize_fuel_type(rows[0])


@router.get("/fuel-types")
@cached_read(60)
def get_available_fuel_types(_user: Dict[str, Any] = Depends(get_current_user)):
    rows = supabase.table("fuel_types").select("*").order("id").execute().data or []
    return [_serialize_fuel_type(r) for r in rows]


@router.get("")
def get_tanks(
    stationId: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    fuelTypeId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    if stationId and stationId != "ALL":
        require_station_access(stationId, _user)
    allowed = get_authorized_station_ids(_user)
    if allowed is not None and not allowed:
        return []
    query = supabase.table("tanks").select("*")
    if allowed is not None:
        query = query.in_("station_id", sorted(allowed))
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)

    rows = query.order("tank_number").execute().data or []

    if fuelTypeId and fuelTypeId != "ALL":
        rows = [r for r in rows if (r.get("fuel_type") or {}).get("id") == fuelTypeId]

    if search and search.strip():
        q = search.strip().lower()
        rows = [
            r
            for r in rows
            if q in (r.get("tank_number") or "").lower()
            or q in (r.get("name") or "").lower()
            or q in ((r.get("fuel_type") or {}).get("name") or "").lower()
        ]

    return [_serialize_tank(r) for r in rows]


@router.get("/summary")
def get_tank_summary(
    stationId: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("tanks").select("*").eq("station_id", stationId).execute().data or []
    fuel_ids = {(r.get("fuel_type") or {}).get("id") for r in rows if (r.get("fuel_type") or {}).get("id")}
    return {
        "totalTanks": len(rows),
        "activeTanks": sum(1 for r in rows if r.get("status") == "Active"),
        "inactiveTanks": sum(1 for r in rows if r.get("status") == "Inactive"),
        "totalCapacity": sum(float(r.get("capacity") or 0) for r in rows),
        "fuelTypesConfiguredCount": len(fuel_ids),
    }


@router.get("/{tank_id}")
def get_tank_by_id(
    tank_id: str,
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("tanks").select("*").eq("id", tank_id)
    if stationId:
        query = query.eq("station_id", stationId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Tank not found")
    return _serialize_tank(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_tank(
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    station_id = body.get("stationId") or stationId
    if not station_id:
        raise HTTPException(status_code=400, detail="stationId is required.")

    tank_number = str(body.get("tankNumber") or "").strip().upper()
    name = str(body.get("name") or "").strip()
    capacity = float(body.get("capacity") or 0)
    fuel_type_id = str(body.get("fuelTypeId") or "")

    if not tank_number or not name:
        raise HTTPException(status_code=400, detail="Tank number and name are required.")
    if capacity <= 0:
        raise HTTPException(status_code=400, detail="Tank capacity must be greater than zero.")

    existing = (
        supabase.table("tanks")
        .select("id")
        .eq("station_id", station_id)
        .ilike("tank_number", tank_number)
        .execute()
        .data
        or []
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f'Tank identifier "{tank_number}" already exists at this station.',
        )

    fuel_type = _resolve_fuel_type(fuel_type_id)
    now = datetime.now(timezone.utc).isoformat()
    station_tanks = supabase.table("tanks").select("id").eq("station_id", station_id).execute().data or []
    new_id = f"tnk-{station_id.replace('stn-', '')}-{str(len(station_tanks) + 1).zfill(2)}-{int(datetime.now(timezone.utc).timestamp()) % 1000}"

    row = {
        "id": new_id,
        "station_id": station_id,
        "tank_number": tank_number,
        "name": name,
        "capacity": capacity,
        "fuel_type": fuel_type,
        "operating_status": body.get("operatingStatus") or "Open",
        "status": body.get("status") or "Active",
        "created_at": now,
        "updated_at": now,
    }
    inserted = supabase.table("tanks").insert(row).execute().data
    _sync_station_tank_count(station_id)
    return _serialize_tank(inserted[0])


@router.put("/{tank_id}")
def update_tank(
    tank_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("tanks").select("*").eq("id", tank_id)
    if stationId or body.get("stationId"):
        query = query.eq("station_id", body.get("stationId") or stationId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Tank with ID "{tank_id}" not found.')
    current = rows[0]
    station_id = current["station_id"]

    tank_number = str(body.get("tankNumber") or current["tank_number"]).strip().upper()
    name = str(body.get("name") or current["name"]).strip()
    capacity = float(body.get("capacity") if body.get("capacity") is not None else current["capacity"])
    if capacity <= 0:
        raise HTTPException(status_code=400, detail="Tank capacity must be greater than zero.")

    conflict = (
        supabase.table("tanks")
        .select("id")
        .eq("station_id", station_id)
        .ilike("tank_number", tank_number)
        .neq("id", tank_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(
            status_code=409,
            detail=f'Tank identifier "{tank_number}" is already used by another tank.',
        )

    fuel_type_id = body.get("fuelTypeId")
    fuel_type = _resolve_fuel_type(fuel_type_id) if fuel_type_id else current["fuel_type"]
    now = datetime.now(timezone.utc).isoformat()

    updates = {
        "tank_number": tank_number,
        "name": name,
        "capacity": capacity,
        "fuel_type": fuel_type,
        "operating_status": body.get("operatingStatus") or current.get("operating_status", "Open"),
        "status": body.get("status") or current.get("status", "Active"),
        "updated_at": now,
    }
    updated = supabase.table("tanks").update(updates).eq("id", tank_id).execute().data
    return _serialize_tank(updated[0])


@router.patch("/{tank_id}/status")
def update_tank_status(
    tank_id: str,
    body: Dict[str, Any],
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("tanks").select("*").eq("id", tank_id)
    if stationId:
        query = query.eq("station_id", stationId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Tank with ID "{tank_id}" not found.')

    new_status = str(body.get("status") or "Active")
    now = datetime.now(timezone.utc).isoformat()
    updates = {
        "status": new_status,
        "operating_status": "Closed" if new_status == "Inactive" else "Open",
        "updated_at": now,
    }
    updated = supabase.table("tanks").update(updates).eq("id", tank_id).execute().data
    return _serialize_tank(updated[0])
