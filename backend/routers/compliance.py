from cache import cached_read
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from auth_utils import get_current_user, require_roles, resolve_dealer_id
from database import supabase

router = APIRouter(prefix="/compliance", tags=["compliance"])


def _calculate_status(expiry_date: Optional[str], current_status: Optional[str] = None) -> str:
    if current_status == "ARCHIVED":
        return "ARCHIVED"
    if not expiry_date:
        return current_status or "ACTIVE"
    try:
        exp_dt = datetime.fromisoformat(expiry_date.replace("Z", "+00:00"))
        if exp_dt.tzinfo is None:
            exp_dt = exp_dt.replace(tzinfo=timezone.utc)
        delta_days = (exp_dt - datetime.now(timezone.utc)).total_seconds() / 86400
        if delta_days < 0:
            return "EXPIRED"
        if current_status == "PENDING_RENEWAL":
            return "PENDING_RENEWAL"
        if delta_days <= 30:
            return "EXPIRING_SOON"
        return "ACTIVE"
    except Exception:
        return current_status or "ACTIVE"


def _serialize_doc(row: Dict[str, Any]) -> Dict[str, Any]:
    computed_status = _calculate_status(row.get("expiry_date"), row.get("status"))
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "stationId": row["station_id"],
        "documentType": row["document_type"],
        "documentNumber": row.get("document_number"),
        "title": row["title"],
        "description": row.get("description"),
        "issuingAuthority": row.get("issuing_authority"),
        "issueDate": row.get("issue_date"),
        "expiryDate": row.get("expiry_date"),
        "renewalDate": row.get("renewal_date"),
        "status": computed_status,
        "attachmentName": row.get("attachment_name"),
        "attachmentUrl": row.get("attachment_url"),
        "version": int(row.get("version") or 1),
        "previousVersionId": row.get("previous_version_id"),
        "uploadedBy": row["uploaded_by"],
        "uploadedAt": row.get("uploaded_at"),
        "updatedAt": row.get("updated_at"),
    }


@router.get("")
def get_documents(
    dealerId: Optional[str] = Query(default=None),
    stationId: Optional[str] = Query(default=None),
    documentType: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    sortField: Optional[str] = Query(default=None),
    sortDirection: Optional[str] = Query(default="asc"),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("compliance_documents").select("*")
    if dealerId:
        query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if documentType and documentType != "ALL":
        query = query.eq("document_type", documentType)

    rows = query.order("uploaded_at", desc=True).execute().data or []
    items = [_serialize_doc(r) for r in rows]

    if status_filter and status_filter != "ALL":
        items = [d for d in items if d["status"] == status_filter]
    if search and search.strip():
        q = search.strip().lower()
        items = [
            d
            for d in items
            if q in d["title"].lower()
            or q in (d.get("documentNumber") or "").lower()
            or q in (d.get("issuingAuthority") or "").lower()
        ]
    if sortField:
        items.sort(key=lambda x: str(x.get(sortField) or ""), reverse=(sortDirection == "desc"))
    return items


@router.get("/summary")
@cached_read(10)
def get_summary_metrics(
    dealerId: Optional[str] = Query(default=None),
    stationId: Optional[str] = Query(default=None),
    _user: Dict[str, Any] = Depends(get_current_user),
):
    query = supabase.table("compliance_documents").select("expiry_date, status")
    if dealerId:
        query = query.eq("dealer_id", resolve_dealer_id(dealerId, _user))
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    rows = query.execute().data or []

    metrics = {
        "totalDocuments": len(rows),
        "active": 0,
        "expiringSoon": 0,
        "expired": 0,
        "pendingRenewal": 0,
    }
    for r in rows:
        st = _calculate_status(r.get("expiry_date"), r.get("status"))
        if st == "ACTIVE":
            metrics["active"] += 1
        elif st == "EXPIRING_SOON":
            metrics["expiringSoon"] += 1
        elif st == "EXPIRED":
            metrics["expired"] += 1
        elif st == "PENDING_RENEWAL":
            metrics["pendingRenewal"] += 1
    return metrics


@router.get("/{doc_id}/versions")
def get_document_versions(
    doc_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("compliance_documents").select("*").execute().data or []
    by_id = {r["id"]: r for r in rows}
    if doc_id not in by_id:
        return []

    versions: List[Dict[str, Any]] = []
    seen = set()

    cur_id: Optional[str] = doc_id
    while cur_id and cur_id in by_id and cur_id not in seen:
        seen.add(cur_id)
        doc = by_id[cur_id]
        versions.append(_serialize_doc(doc))
        cur_id = doc.get("previous_version_id")

    cur_id = doc_id
    while cur_id:
        nxt = next((r for r in rows if r.get("previous_version_id") == cur_id and r["id"] not in seen), None)
        if not nxt:
            break
        seen.add(nxt["id"])
        versions.insert(0, _serialize_doc(nxt))
        cur_id = nxt["id"]

    versions.sort(key=lambda x: x["version"], reverse=True)
    return versions


@router.get("/{doc_id}")
def get_document_by_id(
    doc_id: str,
    _user: Dict[str, Any] = Depends(get_current_user),
):
    rows = supabase.table("compliance_documents").select("*").eq("id", doc_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Document not found.")
    return _serialize_doc(rows[0])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_document(
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN", "COMPLIANCE_AUDITOR")),
):
    now_iso = datetime.now(timezone.utc).isoformat()
    ts = int(datetime.now(timezone.utc).timestamp() * 1000)
    expiry = body.get("expiryDate")
    row = {
        "id": f"doc-{ts}",
        "dealer_id": body.get("dealerId") or current_user.get("dealer_id") or "dealer-01",
        "station_id": body["stationId"],
        "document_type": body["documentType"],
        "document_number": body.get("documentNumber"),
        "title": str(body["title"]).strip(),
        "description": body.get("description"),
        "issuing_authority": body.get("issuingAuthority"),
        "issue_date": body.get("issueDate"),
        "expiry_date": expiry,
        "renewal_date": body.get("renewalDate"),
        "status": _calculate_status(expiry),
        "attachment_name": body.get("attachmentName"),
        "version": 1,
        "uploaded_by": body.get("userId") or current_user["id"],
        "uploaded_at": now_iso,
        "updated_at": now_iso,
    }
    inserted = supabase.table("compliance_documents").insert(row).execute().data
    return _serialize_doc(inserted[0])


@router.put("/{doc_id}")
def update_document(
    doc_id: str,
    body: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN", "COMPLIANCE_AUDITOR")),
):
    rows = supabase.table("compliance_documents").select("*").eq("id", doc_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Document not found.")
    existing = rows[0]

    now_iso = datetime.now(timezone.utc).isoformat()
    create_new_version = bool(body.get("createNewVersion", False))
    expiry = body.get("expiryDate", existing.get("expiry_date"))

    if create_new_version:
        supabase.table("compliance_documents").update({"status": "ARCHIVED", "updated_at": now_iso}).eq("id", doc_id).execute()
        ts = int(datetime.now(timezone.utc).timestamp() * 1000)
        new_row = {
            "id": f"doc-{ts}",
            "dealer_id": existing.get("dealer_id") or "dealer-01",
            "station_id": body.get("stationId", existing["station_id"]),
            "document_type": body.get("documentType", existing["document_type"]),
            "document_number": body.get("documentNumber", existing.get("document_number")),
            "title": str(body.get("title") or existing["title"]).strip(),
            "description": body.get("description", existing.get("description")),
            "issuing_authority": body.get("issuingAuthority", existing.get("issuing_authority")),
            "issue_date": body.get("issueDate", existing.get("issue_date")),
            "expiry_date": expiry,
            "renewal_date": body.get("renewalDate", existing.get("renewal_date")),
            "status": _calculate_status(expiry),
            "attachment_name": body.get("attachmentName", existing.get("attachment_name")),
            "version": int(existing.get("version") or 1) + 1,
            "previous_version_id": existing["id"],
            "uploaded_by": body.get("userId") or current_user["id"],
            "uploaded_at": now_iso,
            "updated_at": now_iso,
        }
        inserted = supabase.table("compliance_documents").insert(new_row).execute().data
        return _serialize_doc(inserted[0])

    updates = {
        "station_id": body.get("stationId", existing["station_id"]),
        "document_type": body.get("documentType", existing["document_type"]),
        "document_number": body.get("documentNumber", existing.get("document_number")),
        "title": str(body.get("title") or existing["title"]).strip(),
        "description": body.get("description", existing.get("description")),
        "issuing_authority": body.get("issuingAuthority", existing.get("issuing_authority")),
        "issue_date": body.get("issueDate", existing.get("issue_date")),
        "expiry_date": expiry,
        "renewal_date": body.get("renewalDate", existing.get("renewal_date")),
        "attachment_name": body.get("attachmentName", existing.get("attachment_name")),
        "status": _calculate_status(expiry, existing.get("status")),
        "updated_at": now_iso,
    }
    updated = supabase.table("compliance_documents").update(updates).eq("id", doc_id).execute().data
    return _serialize_doc(updated[0])


@router.patch("/{doc_id}/archive")
def archive_document(
    doc_id: str,
    _user: Dict[str, Any] = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
):
    rows = supabase.table("compliance_documents").select("id").eq("id", doc_id).limit(1).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Document not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updated = (
        supabase.table("compliance_documents")
        .update({"status": "ARCHIVED", "updated_at": now_iso})
        .eq("id", doc_id)
        .execute()
        .data[0]
    )
    return _serialize_doc(updated)
