from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from auth_utils import get_current_user, require_roles, resolve_dealer_id
from database import supabase

router = APIRouter(prefix="/audits", tags=["audits"])


def _serialize_audit_log(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "stationId": row.get("station_id"),
        "entityType": row["entity_type"],
        "entityId": row["entity_id"],
        "action": row["action"],
        "description": row["description"],
        "performedBy": row["performed_by"],
        "performedAt": row.get("performed_at"),
        "metadata": row.get("metadata") or {},
        "severity": row.get("severity") or "LOW",
    }


def _serialize_reconciliation(row: Dict[str, Any]) -> Dict[str, Any]:
    source_type = row.get("source_type") or "PAYMENT_VARIANCE"
    ref_map = {
        "METER_VARIANCE": "METER_READING",
        "SALES_VARIANCE": "SALE",
        "PAYMENT_VARIANCE": "PAYMENT_RECONCILIATION",
        "INVENTORY_VARIANCE": "INVENTORY",
        "FUEL_RECEIPT_VARIANCE": "FUEL_RECEIPT",
    }
    return {
        "id": row["id"],
        "dealerId": "dealer-01",
        "stationId": row["station_id"],
        "reconciliationType": source_type,
        "referenceType": ref_map.get(source_type, "PAYMENT_RECONCILIATION"),
        "referenceId": row["source_reference_id"],
        "shiftId": row.get("shift_id"),
        "expectedValue": float(row["expected_value"]) if row.get("expected_value") is not None else None,
        "actualValue": float(row["actual_value"]) if row.get("actual_value") is not None else None,
        "variance": float(row["variance"]) if row.get("variance") is not None else None,
        "unit": row.get("unit"),
        "status": row.get("status") or "OPEN",
        "severity": row.get("severity") or "MEDIUM",
        "identifiedAt": row.get("detected_at"),
        "identifiedBy": row.get("attendant_id") or "system",
        "reviewedBy": row.get("attendant_id") if row.get("reviewed_at") else None,
        "reviewedAt": row.get("reviewed_at"),
        "resolutionNotes": row.get("resolution_notes"),
        "createdAt": row.get("detected_at"),
        "updatedAt": row.get("resolved_at") or row.get("reviewed_at") or row.get("detected_at"),
    }


@router.get("/logs")
def get_audit_logs(
    stationId: Optional[str] = Query(default=None),
    entityType: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("audit_logs").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if entityType and entityType != "ALL":
        query = query.eq("entity_type", entityType)
    if action and action != "ALL":
        query = query.eq("action", action)
    if severity and severity != "ALL":
        query = query.eq("severity", severity)

    rows = query.order("performed_at", desc=True).execute().data or []
    items = [_serialize_audit_log(r) for r in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            l
            for l in items
            if q in l["description"].lower() or q in l["entityId"].lower()
        ]
    return items


@router.get("/logs/{log_id}")
def get_audit_log_by_id(
    log_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("audit_logs").select("*").eq("id", log_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Audit log not found.")
    return _serialize_audit_log(rows[0])


@router.get("/reconciliations")
def get_reconciliation_records(
    stationId: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    reconciliationType: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("variances").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if status_filter and status_filter != "ALL":
        query = query.eq("status", status_filter)
    if reconciliationType and reconciliationType != "ALL":
        query = query.eq("source_type", reconciliationType)
    if severity and severity != "ALL":
        query = query.eq("severity", severity)

    rows = query.order("detected_at", desc=True).execute().data or []
    items = [_serialize_reconciliation(r) for r in rows]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            r
            for r in items
            if q in r["referenceId"].lower() or q in (r.get("shiftId") or "").lower()
        ]
    return items


@router.get("/reconciliations/{rec_id}")
def get_reconciliation_by_id(
    rec_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("variances").select("*").eq("id", rec_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Reconciliation record not found.")
    return _serialize_reconciliation(rows[0])


@router.get("/summary")
@cached_read(10)
def get_summary_metrics(
    dealerId: Optional[str] = Query(default=None),
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    log_query = supabase.table("audit_logs").select("performed_at, station_id, dealer_id")
    var_query = supabase.table("variances").select("status, severity, station_id")
    if dealerId:
        log_query = log_query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if stationId and stationId != "ALL":
        log_query = log_query.eq("station_id", stationId)
        var_query = var_query.eq("station_id", stationId)

    logs = log_query.execute().data or []
    recons = var_query.execute().data or []
    today_prefix = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    return {
        "totalEvents": len(logs),
        "todayEvents": sum(1 for l in logs if (l.get("performed_at") or "").startswith(today_prefix)),
        "openReconciliations": sum(1 for r in recons if r.get("status") == "OPEN"),
        "underReviewReconciliations": sum(1 for r in recons if r.get("status") == "UNDER_REVIEW"),
        "resolvedReconciliations": sum(1 for r in recons if r.get("status") in {"RESOLVED", "DISMISSED"}),
        "highCriticalIssues": sum(
            1
            for r in recons
            if r.get("severity") in {"HIGH", "CRITICAL"} and r.get("status") in {"OPEN", "UNDER_REVIEW"}
        ),
    }


@router.patch("/reconciliations/{rec_id}/review")
def review_reconciliation(
    rec_id: str,
    body: Optional[Dict[str, Any]] = None,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("variances").select("*").eq("id", rec_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Reconciliation not found.")
    if rows[0].get("status") != "OPEN":
        raise HTTPException(status_code=400, detail="Can only review OPEN reconciliations.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("variances")
        .update({"status": "UNDER_REVIEW", "reviewed_at": now_iso})
        .eq("id", rec_id)
        .execute()
        .data[0]
    )
    return _serialize_reconciliation(updated)


@router.patch("/reconciliations/{rec_id}/resolve")
def resolve_reconciliation(
    rec_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("variances").select("*").eq("id", rec_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Reconciliation not found.")
    rec = rows[0]
    if rec.get("status") != "UNDER_REVIEW":
        raise HTTPException(status_code=400, detail="Can only resolve reconciliations UNDER_REVIEW.")

    now_iso = datetime.now(timezone.utc).isoformat()
    notes = str(body.get("notes") or "")
    updated = (
        supabase.table("variances")
        .update({"status": "RESOLVED", "resolved_at": now_iso, "resolution_notes": notes})
        .eq("id", rec_id)
        .execute()
        .data[0]
    )

    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    supabase.table("audit_logs").insert(
        {
            "id": f"audit-{ts}",
            "dealer_id": current_user.get("dealer_id") or "dealer-01",
            "station_id": rec.get("station_id"),
            "entity_type": "PAYMENT_RECONCILIATION",
            "entity_id": rec.get("source_reference_id") or rec_id,
            "action": "RESOLVED",
            "description": f"Reconciliation resolved: {notes}",
            "performed_by": body.get("userId") or current_user["id"],
            "performed_at": now_iso,
            "severity": "LOW",
        }
    ).execute()

    return _serialize_reconciliation(updated)


@router.patch("/reconciliations/{rec_id}/dismiss")
def dismiss_reconciliation(
    rec_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("variances").select("*").eq("id", rec_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Reconciliation not found.")
    rec = rows[0]
    if rec.get("status") in {"RESOLVED", "DISMISSED"}:
        raise HTTPException(status_code=400, detail="Cannot dismiss a resolved or already dismissed reconciliation.")

    now_iso = datetime.now(timezone.utc).isoformat()
    notes = str(body.get("notes") or "")
    updated = (
        supabase.table("variances")
        .update({"status": "DISMISSED", "resolved_at": now_iso, "resolution_notes": notes})
        .eq("id", rec_id)
        .execute()
        .data[0]
    )

    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    supabase.table("audit_logs").insert(
        {
            "id": f"audit-{ts}",
            "dealer_id": current_user.get("dealer_id") or "dealer-01",
            "station_id": rec.get("station_id"),
            "entity_type": "PAYMENT_RECONCILIATION",
            "entity_id": rec.get("source_reference_id") or rec_id,
            "action": "REJECTED",
            "description": f"Reconciliation dismissed: {notes}",
            "performed_by": body.get("userId") or current_user["id"],
            "performed_at": now_iso,
            "severity": "LOW",
        }
    ).execute()

    return _serialize_reconciliation(updated)
