from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import shifts, meter_readings, reconciliations, fuel_prices, submissions

app = FastAPI(title="BunkOS API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(shifts.router)
app.include_router(meter_readings.router)
app.include_router(reconciliations.router)
app.include_router(fuel_prices.router)
app.include_router(submissions.router)


@app.get("/health")
def health():
    return {"status": "ok"}
