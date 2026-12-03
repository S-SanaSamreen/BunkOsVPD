import random
import uuid
from typing import Optional

from sqlalchemy.orm import Session

from app.core.exceptions import BusinessValidationError, NotFoundError
from app.models.assets import FuelDispenser, FuelNozzle, FuelType
from app.models.core import Station
from app.models.operations import (
    FuelDispensingRecordModel,
    FuelPriceModel,
    FuelPriceRevisionModel,
    MeterReadingModel,
    PaymentReconciliationModel,
    SaleRecordModel,
    ShiftModel,
)
from app.permissions.rbac import AuthenticatedContext, get_allowed_station_ids, verify_station_access
from app.schemas.operations import (
    FuelDispensingFormData,
    FuelDispensingRecord,
    FuelDispensingSummaryMetrics,
    FuelPrice,
    FuelPriceRevision,
    FuelPriceUpdateFormData,
    MeterReading,
    MeterReadingSummaryMetrics,
    PaymentBreakdownItem,
    PaymentReconciliation,
    SaleRecord,
    SalesFormData,
    SalesSummaryMetrics,
    Shift,
    ShiftFormData,
    ShiftMeterReadingsFormData,
    ShiftSummaryMetrics,
)
from app.utils.helpers import round2, utc_now_iso


def _ft_dict(ft: FuelType) -> dict:
    return {"id": ft.id, "name": ft.name, "code": ft.code, "badgeVariant": ft.badge_variant}


class ForecourtOpsService:
    # ------------------------------------------------------------------
    # FUEL PRICES
    # ------------------------------------------------------------------
    @staticmethod
    def _to_price(r: FuelPriceModel) -> FuelPrice:
        return FuelPrice(
            id=r.id,
            stationId=r.station_id,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            unit=r.unit,  # type: ignore[arg-type]
            currentPrice=float(r.current_price),
            previousPrice=float(r.previous_price),
            priceChange=float(r.price_change),
            effectiveFrom=r.effective_from,
            updatedBy=r.updated_by,
            updatedByName=r.updated_by_name,
            referenceNote=r.reference_note,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def _to_revision(r: FuelPriceRevisionModel) -> FuelPriceRevision:
        return FuelPriceRevision(
            id=r.id,
            stationId=r.station_id,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            unit=r.unit,  # type: ignore[arg-type]
            oldPrice=float(r.old_price),
            newPrice=float(r.new_price),
            changeAmount=float(r.change_amount),
            changePercent=float(r.change_percent),
            effectiveFrom=r.effective_from,
            updatedBy=r.updated_by,
            updatedByName=r.updated_by_name,
            reason=r.reason,
            createdAt=r.created_at,
        )

    @staticmethod
    def get_station_fuel_prices(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> list[FuelPrice]:
        verify_station_access(user, station_id, db)
        rows = db.query(FuelPriceModel).filter(FuelPriceModel.station_id == station_id).all()
        return [ForecourtOpsService._to_price(r) for r in rows]

    @staticmethod
    def get_price_revisions(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        fuel_type_id: Optional[str] = None,
    ) -> list[FuelPriceRevision]:
        verify_station_access(user, station_id, db)
        rows = (
            db.query(FuelPriceRevisionModel)
            .filter(FuelPriceRevisionModel.station_id == station_id)
            .order_by(FuelPriceRevisionModel.created_at.desc())
            .all()
        )
        if fuel_type_id and fuel_type_id != "ALL":
            rows = [r for r in rows if (r.fuel_type or {}).get("id") == fuel_type_id]
        return [ForecourtOpsService._to_revision(r) for r in rows]

    @staticmethod
    def update_fuel_prices(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        data: FuelPriceUpdateFormData,
    ) -> list[FuelPrice]:
        verify_station_access(user, station_id, db)
        st = db.query(Station).filter(Station.id == station_id).first()
        if not st:
            raise NotFoundError("Station not found.")
        now = utc_now_iso()
        effective = data.effectiveFrom or now
        updated_by = user.user_id
        updated_by_name = user.full_name

        existing_rows = db.query(FuelPriceModel).filter(FuelPriceModel.station_id == station_id).all()
        by_ft = {(r.fuel_type or {}).get("id"): r for r in existing_rows}
        ft_map = {ft.id: ft for ft in db.query(FuelType).all()}

        results: list[FuelPrice] = []
        for item in data.updates:
            if item.newPrice <= 0:
                raise BusinessValidationError("Fuel price must be greater than zero.", field="newPrice")
            rounded = round2(item.newPrice)
            existing = by_ft.get(item.fuelTypeId)
            if existing:
                old_price = float(existing.current_price)
                if old_price == rounded:
                    results.append(ForecourtOpsService._to_price(existing))
                    continue
                change = round2(rounded - old_price)
                change_pct = round2((change / old_price) * 100) if old_price > 0 else 0.0
                existing.previous_price = old_price
                existing.current_price = rounded
                existing.price_change = change
                existing.effective_from = effective
                existing.updated_by = updated_by
                existing.updated_by_name = updated_by_name
                existing.reference_note = data.reason
                existing.updated_at = now
                db.add(
                    FuelPriceRevisionModel(
                        id=f"rev-{uuid.uuid4().hex[:8]}",
                        organization_id=st.organization_id,
                        station_id=station_id,
                        fuel_type=existing.fuel_type,
                        unit=existing.unit,
                        old_price=old_price,
                        new_price=rounded,
                        change_amount=change,
                        change_percent=change_pct,
                        effective_from=effective,
                        updated_by=updated_by,
                        updated_by_name=updated_by_name,
                        reason=data.reason,
                        created_at=now,
                    )
                )
                results.append(ForecourtOpsService._to_price(existing))
            else:
                ft = ft_map.get(item.fuelTypeId)
                if not ft:
                    raise BusinessValidationError(f"Unknown fuelTypeId '{item.fuelTypeId}'.")
                unit = "KG" if ft.code in ("CNG", "LPG") else "Litres"
                row = FuelPriceModel(
                    id=f"fp-{station_id}-{ft.id}",
                    organization_id=st.organization_id,
                    station_id=station_id,
                    fuel_type=_ft_dict(ft),
                    unit=unit,
                    current_price=rounded,
                    previous_price=rounded,
                    price_change=0.0,
                    effective_from=effective,
                    updated_by=updated_by,
                    updated_by_name=updated_by_name,
                    reference_note=data.reason,
                    updated_at=now,
                )
                db.add(row)
                results.append(ForecourtOpsService._to_price(row))

        db.commit()
        return results

    # ------------------------------------------------------------------
    # SHIFTS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_shift(s: ShiftModel) -> Shift:
        return Shift(
            id=s.id,
            stationId=s.station_id,
            shiftCode=s.shift_code,
            name=s.name,
            shiftDate=s.shift_date,
            startTime=s.start_time,
            endTime=s.end_time,
            status=s.status,  # type: ignore[arg-type]
            managerId=s.manager_id,
            attendantIds=list(s.attendant_ids or []),
            notes=s.notes,
            createdAt=s.created_at,
            updatedAt=s.updated_at,
            startedAt=s.started_at,
            submittedAt=s.submitted_at,
            verifiedAt=s.verified_at,
            closedAt=s.closed_at,
            cancelledAt=s.cancelled_at,
        )

    @staticmethod
    def list_shifts(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        status: Optional[str] = None,
        date: Optional[str] = None,
        search: Optional[str] = None,
        manager_id: Optional[str] = None,
        attendant_id: Optional[str] = None,
    ) -> list[Shift]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(ShiftModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(ShiftModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(ShiftModel.station_id.in_(allowed))

        if status and status != "ALL":
            q = q.filter(ShiftModel.status == status)
        if date:
            q = q.filter(ShiftModel.shift_date == date)
        if manager_id:
            q = q.filter(ShiftModel.manager_id == manager_id)

        rows = q.order_by(ShiftModel.shift_date.desc(), ShiftModel.start_time.desc()).all()
        shifts = [ForecourtOpsService._to_shift(r) for r in rows]

        if attendant_id:
            shifts = [s for s in shifts if attendant_id in s.attendantIds]
        elif user.role == "PUMP_OPERATOR":
            shifts = [s for s in shifts if user.user_id in s.attendantIds]

        if search:
            q_str = search.lower()
            shifts = [
                s
                for s in shifts
                if q_str in s.name.lower() or q_str in s.shiftCode.lower()
            ]
        return shifts

    @staticmethod
    def get_shift(db: Session, user: AuthenticatedContext, shift_id: str) -> Shift:
        s = db.query(ShiftModel).filter(ShiftModel.id == shift_id).first()
        if not s:
            raise NotFoundError("Shift not found.")
        verify_station_access(user, s.station_id, db)
        return ForecourtOpsService._to_shift(s)

    @staticmethod
    def create_shift(
        db: Session, user: AuthenticatedContext, data: ShiftFormData
    ) -> Shift:
        verify_station_access(user, data.stationId, db)
        st = db.query(Station).filter(Station.id == data.stationId).first()
        if not st:
            raise NotFoundError("Station not found.")
        now = utc_now_iso()
        compact = data.shiftDate.replace("-", "")
        code = f"SH-{compact}-{random.randint(100, 999)}"
        s = ShiftModel(
            id=f"sh-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id,
            station_id=data.stationId,
            shift_code=code,
            name=data.name.strip(),
            shift_date=data.shiftDate,
            start_time=data.startTime,
            end_time=data.endTime,
            status="Scheduled",
            manager_id=data.managerId or user.user_id,
            attendant_ids=list(dict.fromkeys(data.attendantIds)),
            notes=data.notes.strip() if data.notes else None,
            created_at=now,
            updated_at=now,
        )
        db.add(s)
        db.commit()
        db.refresh(s)
        return ForecourtOpsService._to_shift(s)

    @staticmethod
    def update_shift(
        db: Session, user: AuthenticatedContext, shift_id: str, data: ShiftFormData
    ) -> Shift:
        s = db.query(ShiftModel).filter(ShiftModel.id == shift_id).first()
        if not s:
            raise NotFoundError("Shift not found.")
        verify_station_access(user, s.station_id, db)
        s.name = data.name.strip()
        s.shift_date = data.shiftDate
        s.start_time = data.startTime
        s.end_time = data.endTime
        if data.managerId:
            s.manager_id = data.managerId
        s.attendant_ids = list(dict.fromkeys(data.attendantIds))
        s.notes = data.notes.strip() if data.notes else None
        s.updated_at = utc_now_iso()
        db.commit()
        db.refresh(s)
        return ForecourtOpsService._to_shift(s)

    @staticmethod
    def transition_shift(
        db: Session,
        user: AuthenticatedContext,
        shift_id: str,
        target_status: str,
        note: Optional[str] = None,
    ) -> Shift:
        s = db.query(ShiftModel).filter(ShiftModel.id == shift_id).first()
        if not s:
            raise NotFoundError("Shift not found.")
        verify_station_access(user, s.station_id, db)

        allowed_from: dict[str, tuple[str, ...]] = {
            "Open": ("Scheduled", "Submitted", "Under Verification"),
            "Submitted": ("Open",),
            "Under Verification": ("Submitted",),
            "Verified": ("Submitted", "Under Verification"),
            "Closed": ("Verified",),
            "Cancelled": ("Scheduled", "Open"),
        }
        if s.status not in allowed_from.get(target_status, ()):
            raise BusinessValidationError(
                f"Cannot transition shift from '{s.status}' to '{target_status}'."
            )

        now = utc_now_iso()
        s.status = target_status
        s.updated_at = now
        if target_status == "Open" and not s.started_at:
            s.started_at = now
        elif target_status == "Submitted":
            s.submitted_at = now
        elif target_status == "Verified":
            s.verified_at = now
        elif target_status == "Closed":
            s.closed_at = now
        elif target_status == "Cancelled":
            s.cancelled_at = now

        if note:
            s.notes = f"{s.notes} | {note}" if s.notes else note

        db.commit()
        db.refresh(s)
        return ForecourtOpsService._to_shift(s)

    @staticmethod
    def get_shift_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> ShiftSummaryMetrics:
        shifts = ForecourtOpsService.list_shifts(db, user, station_id=station_id)
        return ShiftSummaryMetrics(
            totalShifts=len(shifts),
            openShifts=sum(1 for s in shifts if s.status == "Open"),
            pendingVerification=sum(
                1 for s in shifts if s.status in ("Submitted", "Under Verification")
            ),
            closedShifts=sum(1 for s in shifts if s.status == "Closed"),
            scheduledShifts=sum(1 for s in shifts if s.status == "Scheduled"),
        )

    # ------------------------------------------------------------------
    # METER READINGS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_meter(r: MeterReadingModel) -> MeterReading:
        return MeterReading(
            id=r.id,
            stationId=r.station_id,
            shiftId=r.shift_id,
            dispenserId=r.dispenser_id,
            nozzleId=r.nozzle_id,
            readingType=r.reading_type,  # type: ignore[arg-type]
            readingValue=float(r.reading_value),
            recordedAt=r.recorded_at,
            recordedBy=r.recorded_by,
            status=r.status,  # type: ignore[arg-type]
            verifiedBy=r.verified_by,
            verifiedAt=r.verified_at,
            notes=r.notes,
            returnReason=r.return_reason,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_meter_readings(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        shift_id: Optional[str] = None,
        reading_type: Optional[str] = None,
        status: Optional[str] = None,
        dispenser_id: Optional[str] = None,
    ) -> list[MeterReading]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(MeterReadingModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(MeterReadingModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(MeterReadingModel.station_id.in_(allowed))

        if shift_id and shift_id != "ALL":
            q = q.filter(MeterReadingModel.shift_id == shift_id)
        if reading_type and reading_type != "ALL":
            q = q.filter(MeterReadingModel.reading_type == reading_type)
        if status and status != "ALL":
            q = q.filter(MeterReadingModel.status == status)
        if dispenser_id and dispenser_id != "ALL":
            q = q.filter(MeterReadingModel.dispenser_id == dispenser_id)
        rows = q.order_by(MeterReadingModel.recorded_at.desc()).all()
        return [ForecourtOpsService._to_meter(r) for r in rows]

    @staticmethod
    def get_meter_reading(
        db: Session, user: AuthenticatedContext, reading_id: str
    ) -> MeterReading:
        row = db.query(MeterReadingModel).filter(MeterReadingModel.id == reading_id).first()
        if not row:
            raise NotFoundError("Meter reading not found.")
        verify_station_access(user, row.station_id, db)
        return ForecourtOpsService._to_meter(row)

    @staticmethod
    def save_shift_meter_readings(
        db: Session, user: AuthenticatedContext, data: ShiftMeterReadingsFormData
    ) -> list[MeterReading]:
        verify_station_access(user, data.stationId, db)
        shift = (
            db.query(ShiftModel)
            .filter(ShiftModel.id == data.shiftId, ShiftModel.station_id == data.stationId)
            .first()
        )
        if not shift:
            raise NotFoundError("Shift not found for this station.")

        now = utc_now_iso()
        results: list[MeterReading] = []
        for entry in data.entries:
            if entry.readingValue < 0:
                raise BusinessValidationError("Meter reading value cannot be negative.")
            if data.readingType == "CLOSING":
                opening = (
                    db.query(MeterReadingModel)
                    .filter(
                        MeterReadingModel.shift_id == data.shiftId,
                        MeterReadingModel.nozzle_id == entry.nozzleId,
                        MeterReadingModel.reading_type == "OPENING",
                    )
                    .first()
                )
                if opening and entry.readingValue < float(opening.reading_value):
                    raise BusinessValidationError(
                        f"Closing reading ({entry.readingValue}) cannot be less than opening reading ({opening.reading_value}) for nozzle {entry.nozzleId}."
                    )

            existing = (
                db.query(MeterReadingModel)
                .filter(
                    MeterReadingModel.shift_id == data.shiftId,
                    MeterReadingModel.nozzle_id == entry.nozzleId,
                    MeterReadingModel.reading_type == data.readingType,
                )
                .first()
            )
            if existing:
                if existing.status == "Verified":
                    raise BusinessValidationError("Verified readings cannot be modified.")
                existing.reading_value = round2(entry.readingValue)
                existing.status = data.status
                existing.recorded_by = user.user_id
                existing.recorded_at = now
                if entry.notes is not None:
                    existing.notes = entry.notes
                if data.status == "Submitted":
                    existing.return_reason = None
                existing.updated_at = now
                results.append(ForecourtOpsService._to_meter(existing))
            else:
                row = MeterReadingModel(
                    id=f"mr-{uuid.uuid4().hex[:8]}",
                    organization_id=shift.organization_id,
                    station_id=data.stationId,
                    shift_id=data.shiftId,
                    dispenser_id=entry.dispenserId,
                    nozzle_id=entry.nozzleId,
                    reading_type=data.readingType,
                    reading_value=round2(entry.readingValue),
                    recorded_at=now,
                    recorded_by=user.user_id,
                    status=data.status,
                    notes=entry.notes,
                    created_at=now,
                    updated_at=now,
                )
                db.add(row)
                results.append(ForecourtOpsService._to_meter(row))

        db.commit()
        return results

    @staticmethod
    def transition_shift_meter_readings(
        db: Session,
        user: AuthenticatedContext,
        shift_id: str,
        reading_type: str,
        target_status: str,
        notes: Optional[str] = None,
        reason: Optional[str] = None,
    ) -> list[MeterReading]:
        shift = db.query(ShiftModel).filter(ShiftModel.id == shift_id).first()
        if not shift:
            raise NotFoundError("Shift not found.")
        verify_station_access(user, shift.station_id, db)
        rows = (
            db.query(MeterReadingModel)
            .filter(
                MeterReadingModel.shift_id == shift_id,
                MeterReadingModel.reading_type == reading_type,
            )
            .all()
        )
        if not rows:
            raise NotFoundError("No meter readings found for this shift and reading type.")
        now = utc_now_iso()
        for r in rows:
            r.status = target_status
            r.updated_at = now
            if target_status == "Submitted":
                r.return_reason = None
            elif target_status == "Verified":
                r.verified_by = user.user_id
                r.verified_at = now
                if notes:
                    r.notes = notes
            elif target_status == "Returned":
                if not reason:
                    raise BusinessValidationError("Return reason is required.", field="reason")
                r.return_reason = reason
        db.commit()
        return [ForecourtOpsService._to_meter(r) for r in rows]

    @staticmethod
    def get_meter_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> MeterReadingSummaryMetrics:
        rows = ForecourtOpsService.list_meter_readings(db, user, station_id=station_id)
        return MeterReadingSummaryMetrics(
            totalReadings=len(rows),
            pendingVerification=sum(
                1 for r in rows if r.status in ("Submitted", "Under Verification")
            ),
            verified=sum(1 for r in rows if r.status == "Verified"),
            returned=sum(1 for r in rows if r.status == "Returned"),
            openingReadings=sum(1 for r in rows if r.readingType == "OPENING"),
            closingReadings=sum(1 for r in rows if r.readingType == "CLOSING"),
        )

    # ------------------------------------------------------------------
    # FUEL DISPENSING
    # ------------------------------------------------------------------
    @staticmethod
    def _to_dispensing(r: FuelDispensingRecordModel) -> FuelDispensingRecord:
        return FuelDispensingRecord(
            id=r.id,
            stationId=r.station_id,
            shiftId=r.shift_id,
            dispenserId=r.dispenser_id,
            nozzleId=r.nozzle_id,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            openingMeterReadingId=r.opening_meter_reading_id,
            closingMeterReadingId=r.closing_meter_reading_id,
            openingReadingValue=float(r.opening_reading_value) if r.opening_reading_value is not None else None,
            closingReadingValue=float(r.closing_reading_value) if r.closing_reading_value is not None else None,
            dispensedQuantity=float(r.dispensed_quantity) if r.dispensed_quantity is not None else None,
            unit=r.unit,  # type: ignore[arg-type]
            ratePerUnit=float(r.rate_per_unit) if r.rate_per_unit is not None else None,
            grossAmount=float(r.gross_amount) if r.gross_amount is not None else None,
            recordedBy=r.recorded_by,
            recordedAt=r.recorded_at,
            status=r.status,  # type: ignore[arg-type]
            reviewedBy=r.reviewed_by,
            reviewedAt=r.reviewed_at,
            notes=r.notes,
            reviewNotes=r.review_notes,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_dispensing(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        shift_id: Optional[str] = None,
        status: Optional[str] = None,
    ) -> list[FuelDispensingRecord]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(FuelDispensingRecordModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(FuelDispensingRecordModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(FuelDispensingRecordModel.station_id.in_(allowed))
        if shift_id and shift_id != "ALL":
            q = q.filter(FuelDispensingRecordModel.shift_id == shift_id)
        if status and status != "ALL":
            q = q.filter(FuelDispensingRecordModel.status == status)
        rows = q.order_by(FuelDispensingRecordModel.recorded_at.desc()).all()
        return [ForecourtOpsService._to_dispensing(r) for r in rows]

    @staticmethod
    def get_dispensing_record(
        db: Session, user: AuthenticatedContext, record_id: str
    ) -> FuelDispensingRecord:
        row = (
            db.query(FuelDispensingRecordModel)
            .filter(FuelDispensingRecordModel.id == record_id)
            .first()
        )
        if not row:
            raise NotFoundError("Fuel dispensing record not found.")
        verify_station_access(user, row.station_id, db)
        return ForecourtOpsService._to_dispensing(row)

    @staticmethod
    def upsert_dispensing(
        db: Session, user: AuthenticatedContext, data: FuelDispensingFormData
    ) -> FuelDispensingRecord:
        verify_station_access(user, data.stationId, db)
        st = db.query(Station).filter(Station.id == data.stationId).first()
        ft = db.query(FuelType).filter(FuelType.id == data.fuelTypeId).first()
        dispenser = (
            db.query(FuelDispenser)
            .filter(FuelDispenser.id == data.dispenserId, FuelDispenser.station_id == data.stationId)
            .first()
        )
        nozzle = (
            db.query(FuelNozzle)
            .filter(
                FuelNozzle.id == data.nozzleId,
                FuelNozzle.dispenser_id == data.dispenserId,
                FuelNozzle.station_id == data.stationId,
            )
            .first()
        )
        if not st or not ft or not dispenser or not nozzle:
            raise BusinessValidationError("Invalid station, fuel type, dispenser, or nozzle.")

        qty = data.dispensedQuantity
        if qty is None and data.openingReadingValue is not None and data.closingReadingValue is not None:
            if data.closingReadingValue < data.openingReadingValue:
                raise BusinessValidationError("Closing meter reading cannot be less than opening reading.")
            qty = round2(data.closingReadingValue - data.openingReadingValue)
        if qty is not None and qty < 0:
            raise BusinessValidationError("Dispensed quantity cannot be negative.")

        rate = data.ratePerUnit
        if rate is None:
            prices = db.query(FuelPriceModel).filter(FuelPriceModel.station_id == data.stationId).all()
            matched_price = next((p for p in prices if (p.fuel_type or {}).get("id") == ft.id), None)
            rate = float(matched_price.current_price) if matched_price else 0.0

        gross = round2((qty or 0.0) * (rate or 0.0)) if qty is not None else None
        now = utc_now_iso()

        existing = (
            db.query(FuelDispensingRecordModel)
            .filter(
                FuelDispensingRecordModel.shift_id == data.shiftId,
                FuelDispensingRecordModel.dispenser_id == data.dispenserId,
                FuelDispensingRecordModel.nozzle_id == data.nozzleId,
            )
            .first()
        )
        if existing:
            if existing.status == "Reviewed":
                raise BusinessValidationError("Reviewed dispensing records cannot be edited.")
            existing.fuel_type = _ft_dict(ft)
            existing.opening_reading_value = data.openingReadingValue
            existing.closing_reading_value = data.closingReadingValue
            existing.dispensed_quantity = qty
            existing.unit = data.unit
            existing.rate_per_unit = rate
            existing.gross_amount = gross
            existing.recorded_by = user.user_id
            existing.recorded_at = now
            existing.status = data.status
            existing.notes = data.notes
            existing.updated_at = now
            db.commit()
            db.refresh(existing)
            return ForecourtOpsService._to_dispensing(existing)

        row = FuelDispensingRecordModel(
            id=f"fdr-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id,
            station_id=data.stationId,
            shift_id=data.shiftId,
            dispenser_id=data.dispenserId,
            nozzle_id=data.nozzleId,
            fuel_type=_ft_dict(ft),
            opening_reading_value=data.openingReadingValue,
            closing_reading_value=data.closingReadingValue,
            dispensed_quantity=qty,
            unit=data.unit,
            rate_per_unit=rate,
            gross_amount=gross,
            recorded_by=user.user_id,
            recorded_at=now,
            status=data.status,
            notes=data.notes,
            created_at=now,
            updated_at=now,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return ForecourtOpsService._to_dispensing(row)

    @staticmethod
    def transition_shift_dispensing(
        db: Session,
        user: AuthenticatedContext,
        shift_id: str,
        target_status: str,
        review_notes: Optional[str] = None,
    ) -> list[FuelDispensingRecord]:
        shift = db.query(ShiftModel).filter(ShiftModel.id == shift_id).first()
        if not shift:
            raise NotFoundError("Shift not found.")
        verify_station_access(user, shift.station_id, db)
        rows = db.query(FuelDispensingRecordModel).filter(FuelDispensingRecordModel.shift_id == shift_id).all()
        if not rows:
            raise NotFoundError("No dispensing records found for shift.")
        now = utc_now_iso()
        for r in rows:
            r.status = target_status
            r.updated_at = now
            if target_status == "Reviewed":
                r.reviewed_by = user.user_id
                r.reviewed_at = now
                if review_notes:
                    r.review_notes = review_notes
        db.commit()
        return [ForecourtOpsService._to_dispensing(r) for r in rows]

    @staticmethod
    def get_dispensing_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> FuelDispensingSummaryMetrics:
        rows = ForecourtOpsService.list_dispensing(db, user, station_id=station_id)
        return FuelDispensingSummaryMetrics(
            totalRecords=len(rows),
            submitted=sum(1 for r in rows if r.status == "Submitted"),
            underReview=sum(1 for r in rows if r.status == "Under Review"),
            reviewed=sum(1 for r in rows if r.status == "Reviewed"),
            draft=sum(1 for r in rows if r.status == "Draft"),
            totalDispensedVolume=round2(sum(r.dispensedQuantity or 0 for r in rows)),
        )

    # ------------------------------------------------------------------
    # SALES & PAYMENT RECONCILIATIONS
    # ------------------------------------------------------------------
    @staticmethod
    def list_sales(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        shift_id: Optional[str] = None,
        status: Optional[str] = None,
    ) -> list[SaleRecord]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(SaleRecordModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(SaleRecordModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(SaleRecordModel.station_id.in_(allowed))
        if shift_id and shift_id != "ALL":
            q = q.filter(SaleRecordModel.shift_id == shift_id)
        if status and status != "ALL":
            q = q.filter(SaleRecordModel.status == status)
        rows = q.order_by(SaleRecordModel.recorded_at.desc()).all()
        return [
            SaleRecord(
                id=r.id,
                stationId=r.station_id,
                shiftId=r.shift_id,
                fuelType=r.fuel_type,  # type: ignore[arg-type]
                dispenserId=r.dispenser_id,
                nozzleId=r.nozzle_id,
                fuelDispensingRecordId=r.fuel_dispensing_record_id,
                quantity=float(r.quantity),
                unit=r.unit,  # type: ignore[arg-type]
                ratePerUnit=float(r.rate_per_unit),
                amount=float(r.amount),
                paymentMethod=r.payment_method,  # type: ignore[arg-type]
                recordedBy=r.recorded_by,
                recordedAt=r.recorded_at,
                status=r.status,  # type: ignore[arg-type]
                notes=r.notes,
                createdAt=r.created_at,
                updatedAt=r.updated_at,
            )
            for r in rows
        ]

    @staticmethod
    def get_sale(db: Session, user: AuthenticatedContext, sale_id: str) -> SaleRecord:
        r = db.query(SaleRecordModel).filter(SaleRecordModel.id == sale_id).first()
        if not r:
            raise NotFoundError("Sale record not found.")
        verify_station_access(user, r.station_id, db)
        return SaleRecord(
            id=r.id,
            stationId=r.station_id,
            shiftId=r.shift_id,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            dispenserId=r.dispenser_id,
            nozzleId=r.nozzle_id,
            fuelDispensingRecordId=r.fuel_dispensing_record_id,
            quantity=float(r.quantity),
            unit=r.unit,  # type: ignore[arg-type]
            ratePerUnit=float(r.rate_per_unit),
            amount=float(r.amount),
            paymentMethod=r.payment_method,  # type: ignore[arg-type]
            recordedBy=r.recorded_by,
            recordedAt=r.recorded_at,
            status=r.status,  # type: ignore[arg-type]
            notes=r.notes,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def _to_reconciliation(r: PaymentReconciliationModel) -> PaymentReconciliation:
        return PaymentReconciliation(
            id=r.id,
            stationId=r.station_id,
            shiftId=r.shift_id,
            expectedAmount=float(r.expected_amount),
            recordedAmount=float(r.recorded_amount),
            variance=float(r.variance),
            paymentBreakdown=[PaymentBreakdownItem(**p) for p in (r.payment_breakdown or [])],
            salesRecordIds=list(r.sales_record_ids or []),
            status=r.status,  # type: ignore[arg-type]
            recordedBy=r.recorded_by,
            reconciledBy=r.reconciled_by,
            reconciledAt=r.reconciled_at,
            returnReason=r.return_reason,
            notes=r.notes,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_reconciliations(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        shift_id: Optional[str] = None,
        status: Optional[str] = None,
    ) -> list[PaymentReconciliation]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(PaymentReconciliationModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(PaymentReconciliationModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(PaymentReconciliationModel.station_id.in_(allowed))
        if shift_id and shift_id != "ALL":
            q = q.filter(PaymentReconciliationModel.shift_id == shift_id)
        if status and status != "ALL":
            q = q.filter(PaymentReconciliationModel.status == status)
        rows = q.order_by(PaymentReconciliationModel.updated_at.desc()).all()
        return [ForecourtOpsService._to_reconciliation(r) for r in rows]

    @staticmethod
    def save_payment_reconciliation(
        db: Session, user: AuthenticatedContext, data: SalesFormData
    ) -> PaymentReconciliation:
        verify_station_access(user, data.stationId, db)
        shift = (
            db.query(ShiftModel)
            .filter(ShiftModel.id == data.shiftId, ShiftModel.station_id == data.stationId)
            .first()
        )
        if not shift:
            raise NotFoundError("Shift not found for this station.")

        recorded_total = round2(
            data.cashAmount + data.upiAmount + data.cardAmount + (data.otherAmount or 0.0)
        )
        dispensing_rows = (
            db.query(FuelDispensingRecordModel)
            .filter(FuelDispensingRecordModel.shift_id == data.shiftId)
            .all()
        )
        expected_from_dispensing = round2(sum(float(d.gross_amount or 0.0) for d in dispensing_rows))
        expected_total = expected_from_dispensing if expected_from_dispensing > 0 else recorded_total
        variance = round2(recorded_total - expected_total)

        breakdown = [
            {"method": "CASH", "amount": round2(data.cashAmount)},
            {"method": "UPI", "amount": round2(data.upiAmount)},
            {"method": "CARD", "amount": round2(data.cardAmount)},
        ]
        if data.otherAmount:
            breakdown.append({"method": "OTHER", "amount": round2(data.otherAmount)})

        now = utc_now_iso()
        existing = (
            db.query(PaymentReconciliationModel)
            .filter(PaymentReconciliationModel.shift_id == data.shiftId)
            .first()
        )
        if existing:
            existing.expected_amount = expected_total
            existing.recorded_amount = recorded_total
            existing.variance = variance
            existing.payment_breakdown = breakdown
            existing.status = data.status
            existing.recorded_by = user.user_id
            if data.notes is not None:
                existing.notes = data.notes
            if data.attachments is not None:
                existing.attachments = data.attachments
            if data.status == "Submitted":
                existing.return_reason = None
            existing.updated_at = now
            db.commit()
            db.refresh(existing)
            return ForecourtOpsService._to_reconciliation(existing)

        row = PaymentReconciliationModel(
            id=f"pr-{uuid.uuid4().hex[:8]}",
            organization_id=shift.organization_id,
            station_id=data.stationId,
            shift_id=data.shiftId,
            expected_amount=expected_total,
            recorded_amount=recorded_total,
            variance=variance,
            payment_breakdown=breakdown,
            sales_record_ids=[],
            attachments=data.attachments,
            status=data.status,
            recorded_by=user.user_id,
            notes=data.notes,
            created_at=now,
            updated_at=now,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return ForecourtOpsService._to_reconciliation(row)

    @staticmethod
    def transition_reconciliation(
        db: Session,
        user: AuthenticatedContext,
        shift_id: str,
        target_status: str,
        notes: Optional[str] = None,
        reason: Optional[str] = None,
    ) -> PaymentReconciliation:
        rec = (
            db.query(PaymentReconciliationModel)
            .filter(PaymentReconciliationModel.shift_id == shift_id)
            .first()
        )
        if not rec:
            raise NotFoundError("Payment reconciliation not found for shift.")
        verify_station_access(user, rec.station_id, db)
        now = utc_now_iso()
        rec.status = target_status
        rec.updated_at = now
        if target_status == "Submitted":
            rec.return_reason = None
        elif target_status == "Reconciled":
            rec.reconciled_by = user.user_id
            rec.reconciled_at = now
            if notes:
                rec.notes = f"{rec.notes} | {notes}" if rec.notes else notes
        elif target_status == "Returned":
            if not reason:
                raise BusinessValidationError("Return reason is required.", field="reason")
            rec.return_reason = reason
        db.commit()
        db.refresh(rec)
        return ForecourtOpsService._to_reconciliation(rec)

    @staticmethod
    def get_sales_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> SalesSummaryMetrics:
        recs = ForecourtOpsService.list_reconciliations(db, user, station_id=station_id)
        return SalesSummaryMetrics(
            totalSalesAmount=round2(sum(r.expectedAmount for r in recs)),
            totalCollectedAmount=round2(sum(r.recordedAmount for r in recs)),
            totalVariance=round2(sum(r.variance for r in recs)),
            pendingReconciliation=sum(
                1 for r in recs if r.status in ("Submitted", "Under Reconciliation")
            ),
            reconciled=sum(1 for r in recs if r.status == "Reconciled"),
            returned=sum(1 for r in recs if r.status == "Returned"),
            varianceCases=sum(1 for r in recs if abs(r.variance) > 0.01),
        )
