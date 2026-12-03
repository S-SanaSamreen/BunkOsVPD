from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.v1.endpoints import auth, control, forecourt_ops, governance, stations_assets, stock_lubricants
from app.core.config import get_settings
from app.core.database import get_db
from app.schemas.common import HealthResponse
from app.utils.helpers import utc_now_iso

api_router = APIRouter()


@api_router.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    settings = get_settings()
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        database=db_status,
        supabaseConfigured=settings.supabase_configured,
        timestamp=utc_now_iso(),
    )


api_router.include_router(auth.router)
api_router.include_router(control.router)
api_router.include_router(stations_assets.router)
api_router.include_router(forecourt_ops.router)
api_router.include_router(stock_lubricants.router)
api_router.include_router(governance.router)
