from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.permissions.rbac import AuthenticatedContext, get_current_user, require_roles
from app.schemas.assets import (
    DispenserFormData,
    DispenserSummaryMetrics,
    FuelDispenser,
    FuelNozzle,
    FuelSupplier,
    FuelTank,
    NozzleFormData,
    SupplierFormData,
    TankFormData,
    TankSummaryMetrics,
)
from app.schemas.common import FuelTypeRef, StatusUpdatePayload
from app.schemas.core import (
    FuelStation,
    FuelStationSummary,
    ManagedUser,
    StationFormData,
    StationSummaryMetrics,
    UserFormData,
    UserStatusPayload,
    UserSummaryMetrics,
)
from app.schemas.operations import (
    DailyDipBatchFormData,
    DipReading,
    DipReadingSummaryMetrics,
    FuelPrice,
    FuelPriceRevision,
    FuelPriceUpdateFormData,
)
from app.services.forecourt_ops_service import ForecourtOpsService
from app.services.station_assets_service import StationAssetsService
from app.services.stock_lube_service import StockAndLubricantService

router = APIRouter(tags=["Stations, Assets & Staff"])


# --- Fuel Types ---
@router.get("/fuel-types", response_model=List[FuelTypeRef])
def list_fuel_types(
    _user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_fuel_types(db)


# --- Stations ---
@router.get("/stations/summary", response_model=List[FuelStationSummary])
def list_station_summaries(
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_station_summaries(db, user)


@router.get("/stations/summary-metrics", response_model=StationSummaryMetrics)
def get_station_summary_metrics(
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.get_station_summary(db, user)


@router.get("/stations", response_model=List[FuelStation])
def list_stations(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    city: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_stations(db, user, status=status_filter, city=city, search=search)


@router.get("/stations/{station_id}", response_model=FuelStation)
def get_station(
    station_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.get_station(db, user, station_id)


@router.post("/stations", response_model=FuelStation, status_code=status.HTTP_201_CREATED)
def create_station(
    payload: StationFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.create_station(db, user, payload)


@router.put("/stations/{station_id}", response_model=FuelStation)
def update_station(
    station_id: str,
    payload: StationFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_station(db, user, station_id, payload)


@router.patch("/stations/{station_id}/status", response_model=FuelStation)
def update_station_status(
    station_id: str,
    payload: StatusUpdatePayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_station_status(db, user, station_id, payload.status)


# --- Dispensers & Nozzles ---
@router.get("/stations/{station_id}/dispensers/summary", response_model=DispenserSummaryMetrics)
def get_dispenser_summary(
    station_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.get_dispenser_summary(db, user, station_id)


@router.get("/stations/{station_id}/dispensers", response_model=List[FuelDispenser])
def list_dispensers(
    station_id: str,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_dispensers(db, user, station_id, status=status_filter, search=search)


@router.post("/stations/{station_id}/dispensers", response_model=FuelDispenser, status_code=status.HTTP_201_CREATED)
def create_dispenser(
    station_id: str,
    payload: DispenserFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.create_dispenser(db, user, station_id, payload)


@router.put("/stations/{station_id}/dispensers/{dispenser_id}", response_model=FuelDispenser)
def update_dispenser(
    station_id: str,
    dispenser_id: str,
    payload: DispenserFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_dispenser(db, user, station_id, dispenser_id, payload)


@router.patch("/stations/{station_id}/dispensers/{dispenser_id}/status", response_model=FuelDispenser)
def update_dispenser_status(
    station_id: str,
    dispenser_id: str,
    payload: StatusUpdatePayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_dispenser_status(db, user, station_id, dispenser_id, payload.status)


@router.post(
    "/stations/{station_id}/dispensers/{dispenser_id}/nozzles",
    response_model=FuelNozzle,
    status_code=status.HTTP_201_CREATED,
)
def add_nozzle(
    station_id: str,
    dispenser_id: str,
    payload: NozzleFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.add_nozzle(db, user, station_id, dispenser_id, payload)


@router.put(
    "/stations/{station_id}/dispensers/{dispenser_id}/nozzles/{nozzle_id}",
    response_model=FuelNozzle,
)
def update_nozzle(
    station_id: str,
    dispenser_id: str,
    nozzle_id: str,
    payload: NozzleFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_nozzle(db, user, station_id, dispenser_id, nozzle_id, payload)


@router.patch(
    "/stations/{station_id}/dispensers/{dispenser_id}/nozzles/{nozzle_id}/status",
    response_model=FuelNozzle,
)
def update_nozzle_status(
    station_id: str,
    dispenser_id: str,
    nozzle_id: str,
    payload: StatusUpdatePayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_nozzle_status(
        db, user, station_id, dispenser_id, nozzle_id, payload.status
    )


# --- Tanks ---
@router.get("/stations/{station_id}/tanks/summary", response_model=TankSummaryMetrics)
def get_tank_summary(
    station_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.get_tank_summary(db, user, station_id)


@router.get("/stations/{station_id}/tanks", response_model=List[FuelTank])
def list_tanks(
    station_id: str,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    fuelTypeId: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_tanks(
        db, user, station_id, status=status_filter, fuel_type_id=fuelTypeId, search=search
    )


@router.post("/stations/{station_id}/tanks", response_model=FuelTank, status_code=status.HTTP_201_CREATED)
def create_tank(
    station_id: str,
    payload: TankFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.create_tank(db, user, station_id, payload)


@router.put("/stations/{station_id}/tanks/{tank_id}", response_model=FuelTank)
def update_tank(
    station_id: str,
    tank_id: str,
    payload: TankFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_tank(db, user, station_id, tank_id, payload)


@router.patch("/stations/{station_id}/tanks/{tank_id}/status", response_model=FuelTank)
def update_tank_status(
    station_id: str,
    tank_id: str,
    payload: StatusUpdatePayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_tank_status(db, user, station_id, tank_id, payload.status)


# --- Station Fuel Prices & Dip Readings ---
@router.get("/stations/{station_id}/fuel-prices", response_model=List[FuelPrice])
def get_station_fuel_prices(
    station_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_station_fuel_prices(db, user, station_id)


@router.put("/stations/{station_id}/fuel-prices", response_model=List[FuelPrice])
def update_station_fuel_prices(
    station_id: str,
    payload: FuelPriceUpdateFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.update_fuel_prices(db, user, station_id, payload)


@router.get("/stations/{station_id}/fuel-prices/revisions", response_model=List[FuelPriceRevision])
def get_fuel_price_revisions(
    station_id: str,
    fuelTypeId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_price_revisions(db, user, station_id, fuel_type_id=fuelTypeId)


@router.get("/stations/{station_id}/dip-readings/summary", response_model=DipReadingSummaryMetrics)
def get_dip_summary(
    station_id: str,
    date: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.get_dip_summary(db, user, station_id, date=date)


@router.get("/stations/{station_id}/dip-readings", response_model=List[DipReading])
def list_dip_readings(
    station_id: str,
    tankId: Optional[str] = None,
    readingType: Optional[str] = None,
    varianceStatus: Optional[str] = None,
    date: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.list_dip_readings(
        db,
        user,
        station_id,
        tank_id=tankId,
        reading_type=readingType,
        variance_status=varianceStatus,
        date=date,
    )


@router.post("/stations/{station_id}/dip-readings/batch", response_model=List[DipReading])
def submit_dip_batch(
    station_id: str,
    payload: DailyDipBatchFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StockAndLubricantService.submit_dip_batch(db, user, station_id, payload)


# --- Suppliers ---
@router.get("/suppliers/summary")
def get_supplier_summary(
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.get_supplier_summary(db, user)


@router.get("/suppliers", response_model=List[FuelSupplier])
def list_suppliers(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    city: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_suppliers(db, user, status=status_filter, city=city, search=search)


@router.post("/suppliers", response_model=FuelSupplier, status_code=status.HTTP_201_CREATED)
def create_supplier(
    payload: SupplierFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.create_supplier(db, user, payload)


@router.put("/suppliers/{supplier_id}", response_model=FuelSupplier)
def update_supplier(
    supplier_id: str,
    payload: SupplierFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_supplier(db, user, supplier_id, payload)


@router.patch("/suppliers/{supplier_id}/status", response_model=FuelSupplier)
def update_supplier_status(
    supplier_id: str,
    payload: StatusUpdatePayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_supplier_status(db, user, supplier_id, payload.status)


# --- Users ---
@router.get("/users/summary", response_model=UserSummaryMetrics)
def get_user_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.get_user_summary(db, user, station_id=stationId)


@router.get("/users", response_model=List[ManagedUser])
def list_users(
    role: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    stationId: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.list_users(
        db, user, role=role, status=status_filter, station_id=stationId, search=search
    )


@router.post("/users", response_model=ManagedUser, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.create_user(db, user, payload)


@router.put("/users/{user_id}", response_model=ManagedUser)
def update_user(
    user_id: str,
    payload: UserFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_user(db, user, user_id, payload)


@router.patch("/users/{user_id}/status", response_model=ManagedUser)
def update_user_status(
    user_id: str,
    payload: UserStatusPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return StationAssetsService.update_user_status(db, user, user_id, payload.status)
