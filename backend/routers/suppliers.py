from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/suppliers", tags=["suppliers"])


def _serialize_supplier(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "name": row["name"],
        "code": row["code"],
        "contactPerson": row["contact_person"],
        "phone": row["phone"],
        "email": row.get("email"),
        "address": row.get("address") or "",
        "city": row.get("city") or "",
        "state": row.get("state") or "",
        "postalCode": row.get("postal_code") or "",
        "status": row.get("status") or "Active",
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("")
@cached_read(30)
def get_suppliers(
    dealerId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    city: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("suppliers").select("*")
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)

    rows = query.order("created_at", desc=True).execute().data or []
    items = [_serialize_supplier(r) for r in rows]

    if city and city != "ALL":
        items = [s for s in items if s["city"].lower() == city.lower()]
    if search and search.strip():
        q = search.strip().lower()
        items = [
            s
            for s in items
            if q in s["name"].lower()
            or q in s["code"].lower()
            or q in s["contactPerson"].lower()
            or q in s["city"].lower()
            or q in s["state"].lower()
            or q in s["phone"].lower()
            or q in s["address"].lower()
            or q in (s.get("email") or "").lower()
        ]
    return items


@router.get("/summary")
@cached_read(30)
def get_supplier_summary(
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("suppliers").select("status, city")
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.execute().data or []
    cities = {r.get("city") for r in rows if r.get("city")}
    return {
        "totalSuppliers": len(rows),
        "activeSuppliers": sum(1 for r in rows if r.get("status") == "Active"),
        "inactiveSuppliers": sum(1 for r in rows if r.get("status") == "Inactive"),
        "locationsCoveredCount": len(cities),
    }


@router.get("/cities")
@cached_read(30)
def get_available_cities(
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("suppliers").select("city")
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.execute().data or []
    return sorted({r["city"] for r in rows if r.get("city")})


@router.get("/{supplier_id}")
def get_supplier_by_id(
    supplier_id: str,
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("suppliers").select("*").eq("id", supplier_id)
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    return _serialize_supplier(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_supplier(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    dealer_id = body.get("dealerId") or current_user.get("dealer_id") or "dealer-01"
    code = str(body.get("code") or "").strip().upper()
    name = str(body.get("name") or "").strip()
    if not name or not code:
        raise HTTPException(status_code=400, detail="Supplier name and code are required.")

    existing = supabase.table("suppliers").select("id").ilike("code", code).execute().data or []
    if existing:
        raise HTTPException(status_code=409, detail=f'Supplier code "{code}" is already in use by another supplier.')

    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": f"sup-{str(ts)[-6:]}",
        "dealer_id": dealer_id,
        "name": name,
        "code": code,
        "contact_person": str(body.get("contactPerson") or "").strip(),
        "phone": str(body.get("phone") or "").strip(),
        "email": (body.get("email") or "").strip() or None,
        "address": str(body.get("address") or "").strip(),
        "city": str(body.get("city") or "").strip(),
        "state": str(body.get("state") or "").strip(),
        "postal_code": str(body.get("postalCode") or "").strip(),
        "status": body.get("status") or "Active",
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("suppliers").insert(row).execute().data
    return _serialize_supplier(inserted[0])


@router.put("/{supplier_id}")
def update_supplier(
    supplier_id: str,
    body: Dict[str, Any],
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("suppliers").select("*").eq("id", supplier_id)
    if dealerId or body.get("dealerId"):
        query = query.eq("dealer_id", body.get("dealerId") or dealerId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Supplier with ID "{supplier_id}" not found.')
    current = rows[0]

    code = str(body.get("code") or current["code"]).strip().upper()
    conflict = (
        supabase.table("suppliers")
        .select("id")
        .ilike("code", code)
        .neq("id", supplier_id)
        .execute()
        .data
        or []
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f'Supplier code "{code}" is already used by another supplier.')

    now_iso = datetime.now(timezone.utc).isoformat()
    updates = {
        "name": str(body.get("name") or current["name"]).strip(),
        "code": code,
        "contact_person": str(body.get("contactPerson") or current["contact_person"]).strip(),
        "phone": str(body.get("phone") or current["phone"]).strip(),
        "email": (body.get("email") or "").strip() or None,
        "address": str(body.get("address") or current["address"]).strip(),
        "city": str(body.get("city") or current["city"]).strip(),
        "state": str(body.get("state") or current["state"]).strip(),
        "postal_code": str(body.get("postalCode") or current["postal_code"]).strip(),
        "status": body.get("status") or current.get("status", "Active"),
        "updated_at": now_iso,
    }
    updated = supabase.table("suppliers").update(updates).eq("id", supplier_id).execute().data
    return _serialize_supplier(updated[0])


@router.patch("/{supplier_id}/status")
def update_supplier_status(
    supplier_id: str,
    body: Dict[str, Any],
    dealerId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    query = supabase.table("suppliers").select("id").eq("id", supplier_id)
    if dealerId:
        query = query.eq("dealer_id", dealerId)
    rows = query.limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f'Supplier with ID "{supplier_id}" not found.')

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("suppliers")
        .update({"status": str(body.get("status") or "Active"), "updated_at": now_iso})
        .eq("id", supplier_id)
        .execute()
        .data[0]
    )
    return _serialize_supplier(updated)
