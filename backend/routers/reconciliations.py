from fastapi import APIRouter, HTTPException
from typing import Optional
from datetime import datetime
from database import supabase

router = APIRouter(prefix="/reconciliations", tags=["reconciliations"])


@router.get("")
def get_reconciliations(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    status: Optional[str] = None,
):
    query = supabase.table("payment_reconciliations").select("*")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    if shiftId and shiftId != "ALL":
        query = query.eq("shift_id", shiftId)
    if status and status != "ALL":
        query = query.eq("status", status)
    result = query.order("updated_at", desc=True).execute()
    return result.data or []


@router.get("/summary")
def get_summary(stationId: Optional[str] = None):
    query = supabase.table("payment_reconciliations").select("status, expected_amount, recorded_amount, variance")
    if stationId and stationId != "ALL":
        query = query.eq("station_id", stationId)
    data = query.execute().data or []
    return {
        "totalSalesAmount": sum(float(r["expected_amount"]) for r in data),
        "totalCollectedAmount": sum(float(r["recorded_amount"]) for r in data),
        "totalVariance": sum(float(r["variance"]) for r in data),
        "pendingReconciliation": sum(1 for r in data if r["status"] in ["Submitted", "Under Reconciliation"]),
        "reconciled": sum(1 for r in data if r["status"] == "Reconciled"),
        "returned": sum(1 for r in data if r["status"] == "Returned"),
        "varianceCases": sum(1 for r in data if abs(float(r["variance"])) > 0.01),
    }


@router.get("/shift/{shift_id}")
def get_by_shift(shift_id: str):
    result = supabase.table("payment_reconciliations").select("*").eq("shift_id", shift_id).execute()
    data = result.data
    return data[0] if data else None


@router.post("/save")
def save_payment(body: dict):
    now = datetime.utcnow().isoformat()
    recorded_total = body["cashAmount"] + body["upiAmount"] + body["cardAmount"] + body.get("otherAmount", 0)
    breakdown = [
        {"method": "CASH", "amount": body["cashAmount"]},
        {"method": "UPI", "amount": body["upiAmount"]},
        {"method": "CARD", "amount": body["cardAmount"]},
    ]
    if body.get("otherAmount"):
        breakdown.append({"method": "OTHER", "amount": body["otherAmount"]})

    existing = supabase.table("payment_reconciliations").select("*").eq("shift_id", body["shiftId"]).execute().data

    if existing:
        row = existing[0]
        updated = supabase.table("payment_reconciliations").update({
            "expected_amount": recorded_total,
            "recorded_amount": recorded_total,
            "variance": 0,
            "payment_breakdown": breakdown,
            "status": body["status"],
            "recorded_by": body["recordedBy"],
            "notes": body.get("notes", row.get("notes")),
            "return_reason": None if body["status"] == "Submitted" else row.get("return_reason"),
            "updated_at": now,
        }).eq("shift_id", body["shiftId"]).execute()
        return updated.data[0]
    else:
        new_row = {
            "id": f"pr-{int(datetime.utcnow().timestamp() * 1000)}",
            "station_id": body["stationId"],
            "shift_id": body["shiftId"],
            "expected_amount": recorded_total,
            "recorded_amount": recorded_total,
            "variance": 0,
            "payment_breakdown": breakdown,
            "sales_record_ids": [],
            "status": body["status"],
            "recorded_by": body["recordedBy"],
            "notes": body.get("notes"),
            "created_at": now,
            "updated_at": now,
        }
        result = supabase.table("payment_reconciliations").insert(new_row).execute()
        return result.data[0]


@router.patch("/shift/{shift_id}/submit")
def submit_reconciliation(shift_id: str):
    now = datetime.utcnow().isoformat()
    result = supabase.table("payment_reconciliations").update({
        "status": "Submitted", "return_reason": None, "updated_at": now
    }).eq("shift_id", shift_id).execute()
    return result.data[0]


@router.patch("/shift/{shift_id}/begin")
def begin_reconciliation(shift_id: str):
    now = datetime.utcnow().isoformat()
    result = supabase.table("payment_reconciliations").update({
        "status": "Under Reconciliation", "updated_at": now
    }).eq("shift_id", shift_id).execute()
    return result.data[0]


@router.patch("/shift/{shift_id}/reconcile")
def reconcile(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    existing = supabase.table("payment_reconciliations").select("notes").eq("shift_id", shift_id).execute().data
    existing_notes = existing[0].get("notes") if existing else None
    notes = body.get("notes")
    updated_notes = f"{existing_notes} | {notes}" if notes and existing_notes else notes or existing_notes
    result = supabase.table("payment_reconciliations").update({
        "status": "Reconciled", "reconciled_by": body["reconciledBy"],
        "reconciled_at": now, "updated_at": now, "notes": updated_notes
    }).eq("shift_id", shift_id).execute()
    return result.data[0]


@router.patch("/shift/{shift_id}/return")
def return_reconciliation(shift_id: str, body: dict):
    now = datetime.utcnow().isoformat()
    result = supabase.table("payment_reconciliations").update({
        "status": "Returned", "return_reason": body["reason"], "updated_at": now
    }).eq("shift_id", shift_id).execute()
    return result.data[0]
