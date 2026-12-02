from fastapi import APIRouter
from datetime import datetime
from database import supabase

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.get("")
def get_submissions(stationId: str = None):
    query = supabase.table("customer_submissions").select("*")
    if stationId:
        query = query.eq("station_id", stationId)
    result = query.order("submitted_at", desc=True).execute()
    return result.data or []


@router.post("")
def add_submission(body: dict):
    now = datetime.utcnow().isoformat()
    row = {
        "id": f"sub-{int(datetime.utcnow().timestamp() * 1000)}",
        "type": body["type"],
        "station_id": body["stationId"],
        "name": body["name"],
        "phone": body["phone"],
        "message": body["message"],
        "rating": body.get("rating"),
        "submitted_at": now,
        "status": "new",
    }
    result = supabase.table("customer_submissions").insert(row).execute()
    return result.data[0]


@router.patch("/{submission_id}/review")
def mark_reviewed(submission_id: str):
    supabase.table("customer_submissions").update({"status": "reviewed"}).eq("id", submission_id).execute()
    return {"ok": True}
