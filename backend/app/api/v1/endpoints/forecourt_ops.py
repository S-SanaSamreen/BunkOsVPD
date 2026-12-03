from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.permissions.rbac import AuthenticatedContext, get_current_user, require_roles
from app.schemas.operations import (
    FuelDispensingFormData,
    FuelDispensingRecord,
    FuelDispensingReviewPayload,
    FuelDispensingSummaryMetrics,
    MeterReading,
    MeterReadingActionPayload,
    MeterReadingSummaryMetrics,
    PaymentReconciliation,
    SaleRecord,
    SalesFormData,
    SalesSummaryMetrics,
    Shift,
    ShiftActionNotesPayload,
    ShiftFormData,
    ShiftMeterReadingsFormData,
    ShiftSummaryMetrics,
)
from app.services.forecourt_ops_service import ForecourtOpsService

router = APIRouter(tags=["Forecourt Operations"])


# --- Shifts ---
@router.get("/shifts/summary", response_model=ShiftSummaryMetrics)
def get_shift_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_shift_summary(db, user, station_id=stationId)


@router.get("/shifts", response_model=List[Shift])
def list_shifts(
    stationId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    date: Optional[str] = None,
    search: Optional[str] = None,
    managerId: Optional[str] = None,
    attendantId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.list_shifts(
        db,
        user,
        station_id=stationId,
        status=status_q,
        date=date,
        search=search,
        manager_id=managerId,
        attendant_id=attendantId,
    )


@router.get("/shifts/{shift_id}", response_model=Shift)
def get_shift(
    shift_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_shift(db, user, shift_id)


@router.post("/shifts", response_model=Shift, status_code=status.HTTP_201_CREATED)
def create_shift(
    payload: ShiftFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.create_shift(db, user, payload)


@router.put("/shifts/{shift_id}", response_model=Shift)
def update_shift(
    shift_id: str,
    payload: ShiftFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.update_shift(db, user, shift_id, payload)


@router.post("/shifts/{shift_id}/start", response_model=Shift)
def start_shift(
    shift_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(db, user, shift_id, "Open")


@router.post("/shifts/{shift_id}/submit", response_model=Shift)
def submit_shift(
    shift_id: str,
    payload: Optional[ShiftActionNotesPayload] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(
        db, user, shift_id, "Submitted", note=payload.notes if payload else None
    )


@router.post("/shifts/{shift_id}/begin-verification", response_model=Shift)
def begin_shift_verification(
    shift_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(db, user, shift_id, "Under Verification")


@router.post("/shifts/{shift_id}/verify", response_model=Shift)
def verify_shift(
    shift_id: str,
    payload: Optional[ShiftActionNotesPayload] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(
        db, user, shift_id, "Verified", note=payload.notes if payload else None
    )


@router.post("/shifts/{shift_id}/return", response_model=Shift)
def return_shift(
    shift_id: str,
    payload: ShiftActionNotesPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(
        db, user, shift_id, "Open", note=f"Revision requested: {payload.notes or payload.reason or ''}"
    )


@router.post("/shifts/{shift_id}/close", response_model=Shift)
def close_shift(
    shift_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(db, user, shift_id, "Closed")


@router.post("/shifts/{shift_id}/cancel", response_model=Shift)
def cancel_shift(
    shift_id: str,
    payload: Optional[ShiftActionNotesPayload] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift(
        db, user, shift_id, "Cancelled", note=payload.reason if payload else None
    )


# --- Meter Readings ---
@router.get("/meter-readings/summary", response_model=MeterReadingSummaryMetrics)
def get_meter_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_meter_summary(db, user, station_id=stationId)


@router.get("/meter-readings", response_model=List[MeterReading])
def list_meter_readings(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    readingType: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    dispenserId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.list_meter_readings(
        db,
        user,
        station_id=stationId,
        shift_id=shiftId,
        reading_type=readingType,
        status=status_q,
        dispenser_id=dispenserId,
    )


@router.put("/meter-readings/batch", response_model=List[MeterReading])
def save_shift_meter_readings(
    payload: ShiftMeterReadingsFormData,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.save_shift_meter_readings(db, user, payload)


@router.get("/meter-readings/{reading_id}", response_model=MeterReading)
def get_meter_reading(
    reading_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_meter_reading(db, user, reading_id)


@router.post("/meter-readings/shifts/{shift_id}/submit", response_model=List[MeterReading])
def submit_meter_readings(
    shift_id: str,
    payload: MeterReadingActionPayload,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_meter_readings(
        db, user, shift_id, payload.readingType, "Submitted"
    )


@router.post("/meter-readings/shifts/{shift_id}/begin-verification", response_model=List[MeterReading])
def begin_meter_verification(
    shift_id: str,
    payload: MeterReadingActionPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_meter_readings(
        db, user, shift_id, payload.readingType, "Under Verification"
    )


@router.post("/meter-readings/shifts/{shift_id}/verify", response_model=List[MeterReading])
def verify_meter_readings(
    shift_id: str,
    payload: MeterReadingActionPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_meter_readings(
        db, user, shift_id, payload.readingType, "Verified", notes=payload.notes
    )


@router.post("/meter-readings/shifts/{shift_id}/return", response_model=List[MeterReading])
def return_meter_readings(
    shift_id: str,
    payload: MeterReadingActionPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_meter_readings(
        db, user, shift_id, payload.readingType, "Returned", reason=payload.reason
    )


# --- Fuel Dispensing ---
@router.get("/fuel-dispensing/summary", response_model=FuelDispensingSummaryMetrics)
def get_dispensing_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_dispensing_summary(db, user, station_id=stationId)


@router.get("/fuel-dispensing", response_model=List[FuelDispensingRecord])
def list_dispensing(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.list_dispensing(
        db, user, station_id=stationId, shift_id=shiftId, status=status_q
    )


@router.put("/fuel-dispensing", response_model=FuelDispensingRecord)
def upsert_dispensing(
    payload: FuelDispensingFormData,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.upsert_dispensing(db, user, payload)


@router.get("/fuel-dispensing/{record_id}", response_model=FuelDispensingRecord)
def get_dispensing_record(
    record_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_dispensing_record(db, user, record_id)


@router.post("/fuel-dispensing/shifts/{shift_id}/submit", response_model=List[FuelDispensingRecord])
def submit_dispensing(
    shift_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_dispensing(db, user, shift_id, "Submitted")


@router.post("/fuel-dispensing/shifts/{shift_id}/begin-review", response_model=List[FuelDispensingRecord])
def begin_dispensing_review(
    shift_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_dispensing(db, user, shift_id, "Under Review")


@router.post("/fuel-dispensing/shifts/{shift_id}/review", response_model=List[FuelDispensingRecord])
def review_dispensing(
    shift_id: str,
    payload: Optional[FuelDispensingReviewPayload] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_shift_dispensing(
        db, user, shift_id, "Reviewed", review_notes=payload.reviewNotes if payload else None
    )


# --- Sales & Payment Reconciliations ---
@router.get("/sales", response_model=List[SaleRecord])
def list_sales(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.list_sales(
        db, user, station_id=stationId, shift_id=shiftId, status=status_q
    )


@router.get("/sales/{sale_id}", response_model=SaleRecord)
def get_sale(
    sale_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_sale(db, user, sale_id)


@router.get("/payment-reconciliations/summary", response_model=SalesSummaryMetrics)
def get_sales_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.get_sales_summary(db, user, station_id=stationId)


@router.get("/payment-reconciliations", response_model=List[PaymentReconciliation])
def list_reconciliations(
    stationId: Optional[str] = None,
    shiftId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.list_reconciliations(
        db, user, station_id=stationId, shift_id=shiftId, status=status_q
    )


@router.put("/payment-reconciliations", response_model=PaymentReconciliation)
def save_payment_reconciliation(
    payload: SalesFormData,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.save_payment_reconciliation(db, user, payload)


@router.post("/payment-reconciliations/shifts/{shift_id}/submit", response_model=PaymentReconciliation)
def submit_payment_reconciliation(
    shift_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_reconciliation(db, user, shift_id, "Submitted")


@router.post("/payment-reconciliations/shifts/{shift_id}/begin", response_model=PaymentReconciliation)
def begin_payment_reconciliation(
    shift_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_reconciliation(
        db, user, shift_id, "Under Reconciliation"
    )


@router.post("/payment-reconciliations/shifts/{shift_id}/reconcile", response_model=PaymentReconciliation)
def reconcile_payment(
    shift_id: str,
    payload: Optional[ShiftActionNotesPayload] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_reconciliation(
        db, user, shift_id, "Reconciled", notes=payload.notes if payload else None
    )


@router.post("/payment-reconciliations/shifts/{shift_id}/return", response_model=PaymentReconciliation)
def return_payment_reconciliation(
    shift_id: str,
    payload: ShiftActionNotesPayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ForecourtOpsService.transition_reconciliation(
        db, user, shift_id, "Returned", reason=payload.reason or payload.notes
    )
