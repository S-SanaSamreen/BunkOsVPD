from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles
from database import supabase

router = APIRouter(prefix="/variances", tags=["variances"])


def _serialize_variance(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "stationId": row["station_id"],
        "sourceType": row["source_type"],
        "sourceReferenceId": row["source_reference_id"],
        "shiftId": row.get("shift_id"),
        "attendantId": row.get("attendant_id"),
        "attendantName": row.get("attendant_name"),
        "expectedValue": float(row["expected_value"]) if row.get("expected_value") is not None else None,
        "actualValue": float(row["actual_value"]) if row.get("actual_value") is not None else None,
        "variance": float(row["variance"]) if row.get("variance") is not None else None,
        "unit": row.get("unit"),
        "severity": row.get("severity") or "MEDIUM",
        "status": row.get("status") or "OPEN",
        "detectedAt": row.get("detected_at"),
        "reviewedAt": row.get("reviewed_at"),
        "resolvedAt": row.get("resolved_at"),
        "resolutionNotes": row.get("resolution_notes"),
    }


@router.get("")
def get_variances(
    stationId: Optional[str] = Query(default=None),
    status_filter: Optional[List[str]] = Query(default=None, alias="status"),
    sourceType: Optional[List[str]] = Query(default=None),
    severity: Optional[List[str]] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("variances").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)

    rows = query.order("detected_at", desc=True).execute().data or []
    items = [_serialize_variance(r) for r in rows]

    if status_filter:
        items = [i for i in items if i["status"] in status_filter]
    if sourceType:
        items = [i for i in items if i["sourceType"] in sourceType]
    if severity:
        items = [i for i in items if i["severity"] in severity]

    return items


@router.get("/metrics")
@cached_read(5)
def get_metrics(
    stationId: str = Query(...),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("variances").select("*").eq("station_id", stationId).execute().data or []
    return {
        "openVariances": sum(1 for r in rows if r.get("status") == "OPEN"),
        "underReview": sum(1 for r in rows if r.get("status") == "UNDER_REVIEW"),
        "resolved": sum(1 for r in rows if r.get("status") == "RESOLVED"),
        "criticalHighSeverity": sum(1 for r in rows if r.get("severity") in {"CRITICAL", "HIGH"}),
        "meterVariances": sum(1 for r in rows if r.get("source_type") == "METER_VARIANCE"),
        "inventoryVariances": sum(1 for r in rows if r.get("source_type") == "INVENTORY_VARIANCE"),
    }


@router.get("/{variance_id}")
def get_variance(
    variance_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("variances").select("*").eq("id", variance_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Variance record not found.")
    return _serialize_variance(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_variance(
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(get_current_user),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    row = {
        "id": body.get("id") or f"var-{ts}",
        "station_id": body["stationId"],
        "source_type": body["sourceType"],
        "source_reference_id": body["sourceReferenceId"],
        "shift_id": body.get("shiftId"),
        "attendant_id": body.get("attendantId"),
        "attendant_name": body.get("attendantName"),
        "expected_value": body.get("expectedValue"),
        "actual_value": body.get("actualValue"),
        "variance": body.get("variance"),
        "unit": body.get("unit"),
        "severity": body.get("severity") or "MEDIUM",
        "status": body.get("status") or "OPEN",
        "detected_at": body.get("detectedAt") or now_iso,
    }
    inserted = supabase.table("variances").insert(row).execute().data
    return _serialize_variance(inserted[0])


@router.patch("/{variance_id}/review")
def start_review(
    variance_id: str,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("variances").select("*").eq("id", variance_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Variance record not found.")
    item = rows[0]
    if item.get("status") != "OPEN":
        return _serialize_variance(item)

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("variances")
        .update({"status": "UNDER_REVIEW", "reviewed_at": now_iso})
        .eq("id", variance_id)
        .execute()
        .data[0]
    )
    return _serialize_variance(updated)


@router.patch("/{variance_id}/resolve")
def resolve_variance(
    variance_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("variances").select("id").eq("id", variance_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Variance record not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("variances")
        .update(
            {
                "status": "RESOLVED",
                "resolved_at": now_iso,
                "resolution_notes": body.get("resolutionNotes") or "",
            }
        )
        .eq("id", variance_id)
        .execute()
        .data[0]
    )
    return _serialize_variance(updated)


@router.patch("/{variance_id}/dismiss")
def dismiss_variance(
    variance_id: str,
    body: Dict[str, Any],
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("variances").select("id").eq("id", variance_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Variance record not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("variances")
        .update(
            {
                "status": "DISMISSED",
                "resolved_at": now_iso,
                "resolution_notes": body.get("reason") or "",
            }
        )
        .eq("id", variance_id)
        .execute()
        .data[0]
    )
    return _serialize_variance(updated)
