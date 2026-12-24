import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import (
    audits,
    auth,
    compliance,
    control,
    credit,
    dip_readings,
    dispensers,
    fuel_dispensing,
    fuel_prices,
    fuel_receipts,
    insights,
    inventory,
    lubricants,
    maintenance,
    meter_readings,
    notifications,
    reconciliations,
    settings,
    shifts,
    stations,
    submissions,
    suppliers,
    tanks,
    users,
    variances,
    verifications,
)

app = FastAPI(title="BunkOS API", version="1.0.0")

def _parse_cors_config() -> tuple[list[str], bool]:
    raw_origins = os.getenv("CORS_ORIGINS", "")
    origins = [origin.strip().rstrip("/") for origin in raw_origins.split(",") if origin.strip()]
    requested_credentials = os.getenv("CORS_ALLOW_CREDENTIALS", "false").strip().lower() in {
        "1",
        "true",
        "yes",
    }

    if not origins:
        # Preserve reachability when CORS_ORIGINS is not yet set, while never enabling
        # credentials with a wildcard origin (frontend uses Bearer Authorization headers).
        return ["*"], False

    if "*" in origins:
        return ["*"], False

    return origins, requested_credentials


cors_origins, cors_allow_credentials = _parse_cors_config()

# CORS Configuration — set CORS_ORIGINS to comma-separated exact frontend origins.
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=cors_allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(stations.router)
app.include_router(users.router)
app.include_router(tanks.router)
app.include_router(dispensers.router)
app.include_router(shifts.router)
app.include_router(meter_readings.router)
app.include_router(fuel_dispensing.router)
app.include_router(reconciliations.router)
app.include_router(fuel_prices.router)
app.include_router(lubricants.router)
app.include_router(dip_readings.router)
app.include_router(inventory.router)
app.include_router(fuel_receipts.router)
app.include_router(verifications.router)
app.include_router(variances.router)
app.include_router(submissions.router)
app.include_router(suppliers.router)
app.include_router(credit.router)
app.include_router(maintenance.router)
app.include_router(compliance.router)
app.include_router(audits.router)
app.include_router(notifications.router)
app.include_router(settings.router)
app.include_router(control.router)
app.include_router(insights.router)


@app.api_route("/", methods=["GET", "HEAD"])
def root():
    return {"status": "ok", "service": "BunkOS API"}


@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    redis_url = os.getenv("REDIS_URL")
    if not redis_url:
        return {"status": "ok", "redis": "not_configured"}
    try:
        import redis
        client = redis.from_url(redis_url, socket_connect_timeout=2, socket_timeout=2)
        client.ping()
        return {"status": "ok", "redis": "connected"}
    except Exception as exc:
        return {"status": "ok", "redis": f"error: {exc}"}
