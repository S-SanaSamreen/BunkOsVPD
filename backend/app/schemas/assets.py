from typing import List, Literal, Optional
from pydantic import Field
from app.schemas.common import BunkOSStatus, CamelModel, FuelTypeRef


# --- Dispensers & Nozzles ---
class FuelNozzle(CamelModel):
    id: str
    stationId: str
    dispenserId: str
    nozzleNumber: str
    fuelType: FuelTypeRef
    status: BunkOSStatus
    createdAt: str
    updatedAt: str


class FuelDispenser(CamelModel):
    id: str
    stationId: str
    dispenserNumber: str
    name: str
    makeModel: Optional[str] = None
    operatingStatus: Literal["Open", "Closed", "Maintenance"]
    status: BunkOSStatus
    nozzles: List[FuelNozzle]
    nozzleCount: int
    createdAt: str
    updatedAt: str


class DispenserFormData(CamelModel):
    dispenserNumber: str
    name: str
    makeModel: Optional[str] = None
    operatingStatus: Literal["Open", "Closed", "Maintenance"]
    status: BunkOSStatus


class NozzleFormData(CamelModel):
    nozzleNumber: str
    fuelTypeId: str
    status: BunkOSStatus


class DispenserSummaryMetrics(CamelModel):
    totalDispensers: int
    activeDispensers: int
    inactiveDispensers: int
    totalNozzles: int
    activeNozzles: int
    inactiveNozzles: int


# --- Tanks ---
class FuelTank(CamelModel):
    id: str
    stationId: str
    tankNumber: str
    name: str
    capacity: int
    fuelType: FuelTypeRef
    operatingStatus: Literal["Open", "Closed", "Maintenance"]
    status: BunkOSStatus
    createdAt: str
    updatedAt: str


class TankFormData(CamelModel):
    tankNumber: str
    name: str
    capacity: int = Field(..., gt=0)
    fuelTypeId: str
    operatingStatus: Literal["Open", "Closed", "Maintenance"]
    status: BunkOSStatus


class TankSummaryMetrics(CamelModel):
    totalTanks: int
    activeTanks: int
    inactiveTanks: int
    totalCapacity: int
    fuelTypesConfiguredCount: int


# --- Suppliers ---
class FuelSupplier(CamelModel):
    id: str
    dealerId: str
    name: str
    code: str
    contactPerson: str
    phone: str
    email: Optional[str] = None
    address: str
    city: str
    state: str
    postalCode: str
    status: BunkOSStatus
    createdAt: str
    updatedAt: str


class SupplierFormData(CamelModel):
    name: str
    code: str
    contactPerson: str
    phone: str
    email: Optional[str] = None
    address: str
    city: str
    state: str
    postalCode: str
    status: Optional[BunkOSStatus] = "Active"


class SupplierSummaryMetrics(CamelModel):
    totalSuppliers: int
    activeSuppliers: int
    inactiveSuppliers: int
    locationsCoveredCount: int
