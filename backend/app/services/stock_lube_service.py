import uuid
from typing import Optional

from sqlalchemy.orm import Session

from app.core.exceptions import BusinessValidationError, ConflictError, NotFoundError
from app.models.assets import FuelSupplier, FuelTank, FuelType
from app.models.core import Station
from app.models.operations import (
    DipReadingModel,
    FuelInventoryModel,
    FuelReceiptModel,
    InventoryAdjustmentModel,
    InventoryMovementModel,
    LubricantProductModel,
    LubricantSaleEntryModel,
)
from app.permissions.rbac import AuthenticatedContext, get_allowed_station_ids, verify_station_access
from app.schemas.operations import (
    DailyDipBatchFormData,
    DipReading,
    DipReadingSummaryMetrics,
    FuelInventory,
    FuelReceipt,
    FuelReceiptDiscrepancyData,
    FuelReceiptFormData,
    FuelReceiptSummaryMetrics,
    FuelReceiptVerificationData,
    InventoryAdjustmentFormData,
    InventoryAdjustmentRequest,
    InventoryMovement,
    InventorySummaryMetrics,
    LubricantCatalogInput,
    LubricantProduct,
    LubricantSaleEntry,
    LubricantSaleInput,
    LubricantSummaryMetrics,
)
from app.utils.helpers import round2, today_iso, utc_now_iso


def _compute_stock_status(closing: float, capacity: float) -> tuple[float, float, str]:
    pct = round2((closing / capacity) * 100) if capacity > 0 else 0.0
    avail = round2(max(0.0, capacity - closing))
    if closing <= 0:
        status = "Unavailable"
    elif pct <= 12.0:
        status = "Critical"
    elif pct <= 25.0:
        status = "Low"
    else:
        status = "Normal"
    return pct, avail, status


def _compute_dip_variance_status(variance_pct: float, water_mm: float) -> str:
    if water_mm >= 15.0 or abs(variance_pct) >= 2.0:
        return "Critical"
    if water_mm > 0.0 or abs(variance_pct) >= 0.75:
        return "Warning"
    return "Normal"


class StockAndLubricantService:
    # ------------------------------------------------------------------
    # INVENTORY
    # ------------------------------------------------------------------
    @staticmethod
    def _to_inv(r: FuelInventoryModel) -> FuelInventory:
        return FuelInventory(
            id=r.id,
            stationId=r.station_id,
            tankId=r.tank_id,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            openingStock=float(r.opening_stock),
            fuelReceived=float(r.fuel_received),
            fuelDispensed=float(r.fuel_dispensed),
            adjustments=float(r.adjustments),
            closingStock=float(r.closing_stock),
            tankCapacity=float(r.tank_capacity),
            availableCapacity=float(r.available_capacity),
            stockLevelPercentage=float(r.stock_level_percentage),
            stockStatus=r.stock_status,  # type: ignore[arg-type]
            lastUpdatedAt=r.last_updated_at,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_inventory(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        tank_id: Optional[str] = None,
        stock_status: Optional[str] = None,
    ) -> list[FuelInventory]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(FuelInventoryModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(FuelInventoryModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(FuelInventoryModel.station_id.in_(allowed))
        if tank_id and tank_id != "ALL":
            q = q.filter(FuelInventoryModel.tank_id == tank_id)
        if stock_status and stock_status != "ALL":
            q = q.filter(FuelInventoryModel.stock_status == stock_status)
        return [StockAndLubricantService._to_inv(r) for r in q.all()]

    @staticmethod
    def list_movements(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        tank_id: Optional[str] = None,
        movement_type: Optional[str] = None,
    ) -> list[InventoryMovement]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(InventoryMovementModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(InventoryMovementModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(InventoryMovementModel.station_id.in_(allowed))
        if tank_id and tank_id != "ALL":
            q = q.filter(InventoryMovementModel.tank_id == tank_id)
        if movement_type and movement_type != "ALL":
            q = q.filter(InventoryMovementModel.movement_type == movement_type)
        rows = q.order_by(InventoryMovementModel.recorded_at.desc()).all()
        return [
            InventoryMovement(
                id=r.id,
                stationId=r.station_id,
                tankId=r.tank_id,
                fuelType=r.fuel_type,  # type: ignore[arg-type]
                movementType=r.movement_type,  # type: ignore[arg-type]
                quantity=float(r.quantity),
                unit=r.unit,  # type: ignore[arg-type]
                referenceType=r.reference_type,  # type: ignore[arg-type]
                referenceId=r.reference_id,
                reason=r.reason,
                notes=r.notes,
                recordedBy=r.recorded_by,
                recordedAt=r.recorded_at,
                status=r.status,  # type: ignore[arg-type]
                createdAt=r.created_at,
            )
            for r in rows
        ]

    @staticmethod
    def list_adjustments(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> list[InventoryAdjustmentRequest]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(InventoryAdjustmentModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(InventoryAdjustmentModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(InventoryAdjustmentModel.station_id.in_(allowed))
        rows = q.order_by(InventoryAdjustmentModel.requested_at.desc()).all()
        return [
            InventoryAdjustmentRequest(
                id=r.id,
                stationId=r.station_id,
                tankId=r.tank_id,
                fuelType=r.fuel_type,  # type: ignore[arg-type]
                adjustmentQuantity=float(r.adjustment_quantity),
                reason=r.reason,  # type: ignore[arg-type]
                notes=r.notes,
                status=r.status,  # type: ignore[arg-type]
                requestedBy=r.requested_by,
                requestedAt=r.requested_at,
                reviewedBy=r.reviewed_by,
                reviewedAt=r.reviewed_at,
                reviewNotes=r.review_notes,
                createdAt=r.created_at,
            )
            for r in rows
        ]

    @staticmethod
    def submit_adjustment(
        db: Session, user: AuthenticatedContext, data: InventoryAdjustmentFormData
    ) -> InventoryAdjustmentRequest:
        verify_station_access(user, data.stationId, db)
        if data.adjustmentQuantity == 0:
            raise BusinessValidationError("Adjustment quantity cannot be zero.", field="adjustmentQuantity")
        if not data.notes.strip():
            raise BusinessValidationError("Adjustment notes are required.", field="notes")
        tank = (
            db.query(FuelTank)
            .filter(FuelTank.id == data.tankId, FuelTank.station_id == data.stationId)
            .first()
        )
        if not tank:
            raise NotFoundError("Tank not found for this station.")
        ft = db.query(FuelType).filter(FuelType.id == tank.fuel_type_id).first()
        ft_dict = {
            "id": ft.id,
            "name": ft.name,
            "code": ft.code,
            "badgeVariant": ft.badge_variant,
        } if ft else {"id": tank.fuel_type_id, "name": "Fuel", "code": "MS", "badgeVariant": "petrol"}

        now = utc_now_iso()
        adj = InventoryAdjustmentModel(
            id=f"adj-{uuid.uuid4().hex[:8]}",
            organization_id=tank.organization_id,
            station_id=data.stationId,
            tank_id=data.tankId,
            fuel_type=ft_dict,
            adjustment_quantity=round2(data.adjustmentQuantity),
            reason=data.reason,
            notes=data.notes.strip(),
            status="Pending",
            requested_by=user.user_id,
            requested_at=now,
            created_at=now,
        )
        db.add(adj)
        db.commit()
        db.refresh(adj)
        return StockAndLubricantService.list_adjustments(db, user, data.stationId)[0]

    @staticmethod
    def review_adjustment(
        db: Session,
        user: AuthenticatedContext,
        adjustment_id: str,
        approve: bool,
        review_notes: Optional[str] = None,
    ) -> InventoryAdjustmentRequest:
        adj = db.query(InventoryAdjustmentModel).filter(InventoryAdjustmentModel.id == adjustment_id).first()
        if not adj:
            raise NotFoundError("Adjustment request not found.")
        verify_station_access(user, adj.station_id, db)
        if adj.status != "Pending":
            raise BusinessValidationError("Only Pending adjustments can be reviewed.")

        now = utc_now_iso()
        adj.reviewed_by = user.user_id
        adj.reviewed_at = now
        adj.review_notes = review_notes

        if approve:
            adj.status = "Approved"
            inv = db.query(FuelInventoryModel).filter(FuelInventoryModel.tank_id == adj.tank_id).first()
            if inv:
                new_closing = round2(float(inv.closing_stock) + float(adj.adjustment_quantity))
                if new_closing < 0:
                    raise BusinessValidationError("Adjustment would result in negative tank stock.")
                inv.adjustments = round2(float(inv.adjustments) + float(adj.adjustment_quantity))
                inv.closing_stock = new_closing
                pct, avail, st_status = _compute_stock_status(new_closing, float(inv.tank_capacity))
                inv.stock_level_percentage = pct
                inv.available_capacity = avail
                inv.stock_status = st_status
                inv.last_updated_at = now
                inv.updated_at = now

            db.add(
                InventoryMovementModel(
                    id=f"mov-{uuid.uuid4().hex[:8]}",
                    organization_id=adj.organization_id,
                    station_id=adj.station_id,
                    tank_id=adj.tank_id,
                    fuel_type=adj.fuel_type,
                    movement_type="ADJUSTMENT",
                    quantity=float(adj.adjustment_quantity),
                    unit="Litres",
                    reference_type="MANUAL_ADJUSTMENT",
                    reference_id=adj.id,
                    reason=adj.reason,
                    notes=review_notes or adj.notes,
                    recorded_by=user.user_id,
                    recorded_at=now,
                    status="Approved",
                    created_at=now,
                )
            )
        else:
            adj.status = "Rejected"

        db.commit()
        return [a for a in StockAndLubricantService.list_adjustments(db, user, adj.station_id) if a.id == adj.id][0]

    @staticmethod
    def get_inventory_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> InventorySummaryMetrics:
        items = StockAndLubricantService.list_inventory(db, user, station_id=station_id)
        adjs = StockAndLubricantService.list_adjustments(db, user, station_id=station_id)
        return InventorySummaryMetrics(
            totalFuelStock=round2(sum(i.closingStock for i in items)),
            totalCapacity=round2(sum(i.tankCapacity for i in items)),
            totalFuelReceived=round2(sum(i.fuelReceived for i in items)),
            totalFuelDispensed=round2(sum(i.fuelDispensed for i in items)),
            lowStockTanksCount=sum(1 for i in items if i.stockStatus == "Low"),
            criticalStockTanksCount=sum(1 for i in items if i.stockStatus == "Critical"),
            pendingAdjustmentsCount=sum(1 for a in adjs if a.status == "Pending"),
        )

    # ------------------------------------------------------------------
    # FUEL RECEIPTS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_receipt(r: FuelReceiptModel) -> FuelReceipt:
        return FuelReceipt(
            id=r.id,
            stationId=r.station_id,
            supplierId=r.supplier_id,
            supplierName=r.supplier_name,
            supplierCode=r.supplier_code,
            deliveryNumber=r.delivery_number,
            tankerNumber=r.tanker_number,
            driverName=r.driver_name,
            deliveryDate=r.delivery_date,
            receivingTankId=r.receiving_tank_id,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            expectedQuantity=float(r.expected_quantity),
            receivedQuantity=float(r.received_quantity),
            unit=r.unit,  # type: ignore[arg-type]
            variance=float(r.variance),
            status=r.status,  # type: ignore[arg-type]
            receivedBy=r.received_by,
            verifiedBy=r.verified_by,
            verifiedAt=r.verified_at,
            returnedBy=r.returned_by,
            returnedAt=r.returned_at,
            returnReason=r.return_reason,
            discrepancyReason=r.discrepancy_reason,
            notes=r.notes,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_receipts(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[FuelReceipt]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(FuelReceiptModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(FuelReceiptModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(FuelReceiptModel.station_id.in_(allowed))
        if status and status != "ALL":
            q = q.filter(FuelReceiptModel.status == status)
        rows = q.order_by(FuelReceiptModel.delivery_date.desc()).all()
        if search:
            s = search.lower()
            rows = [
                r
                for r in rows
                if s in r.delivery_number.lower()
                or s in r.tanker_number.lower()
                or s in r.supplier_name.lower()
            ]
        return [StockAndLubricantService._to_receipt(r) for r in rows]

    @staticmethod
    def get_receipt(
        db: Session, user: AuthenticatedContext, receipt_id: str
    ) -> FuelReceipt:
        rec = db.query(FuelReceiptModel).filter(FuelReceiptModel.id == receipt_id).first()
        if not rec:
            raise NotFoundError("Fuel receipt not found.")
        verify_station_access(user, rec.station_id, db)
        return StockAndLubricantService._to_receipt(rec)

    @staticmethod
    def update_receipt(
        db: Session,
        user: AuthenticatedContext,
        receipt_id: str,
        data: dict,
    ) -> FuelReceipt:
        rec = db.query(FuelReceiptModel).filter(FuelReceiptModel.id == receipt_id).first()
        if not rec:
            raise NotFoundError("Fuel receipt not found.")
        verify_station_access(user, rec.station_id, db)
        if rec.status in ("Verified",):
            raise BusinessValidationError("Verified receipt cannot be modified.")
        expected = float(data["expectedQuantity"]) if data.get("expectedQuantity") is not None else float(rec.expected_quantity)
        received = float(data["receivedQuantity"]) if data.get("receivedQuantity") is not None else float(rec.received_quantity)
        if expected <= 0 or received < 0:
            raise BusinessValidationError("Quantities must be positive.")
        if data.get("supplierId"):
            sup = db.query(FuelSupplier).filter(FuelSupplier.id == data["supplierId"]).first()
            if not sup:
                raise BusinessValidationError("Invalid supplier.")
            rec.supplier_id = sup.id
            rec.supplier_name = sup.name
            rec.supplier_code = sup.code
        if data.get("receivingTankId"):
            tank = (
                db.query(FuelTank)
                .filter(FuelTank.id == data["receivingTankId"], FuelTank.station_id == rec.station_id)
                .first()
            )
            if not tank:
                raise BusinessValidationError("Invalid receiving tank.")
            rec.receiving_tank_id = tank.id
            ft = db.query(FuelType).filter(FuelType.id == tank.fuel_type_id).first()
            if ft:
                rec.fuel_type = {
                    "id": ft.id,
                    "name": ft.name,
                    "code": ft.code,
                    "badgeVariant": ft.badge_variant,
                }
        if data.get("deliveryNumber") is not None:
            rec.delivery_number = str(data["deliveryNumber"]).strip()
        if data.get("tankerNumber") is not None:
            rec.tanker_number = str(data["tankerNumber"]).strip().upper()
        if "driverName" in data:
            rec.driver_name = data["driverName"]
        if data.get("deliveryDate") is not None:
            rec.delivery_date = data["deliveryDate"]
        if "notes" in data:
            rec.notes = data["notes"]
        rec.expected_quantity = round2(expected)
        rec.received_quantity = round2(received)
        rec.variance = round2(received - expected)
        rec.updated_at = utc_now_iso()
        db.commit()
        db.refresh(rec)
        return StockAndLubricantService._to_receipt(rec)

    @staticmethod
    def submit_receipt(
        db: Session, user: AuthenticatedContext, receipt_id: str
    ) -> FuelReceipt:
        rec = db.query(FuelReceiptModel).filter(FuelReceiptModel.id == receipt_id).first()
        if not rec:
            raise NotFoundError("Fuel receipt not found.")
        verify_station_access(user, rec.station_id, db)
        if rec.status in ("Verified",):
            raise BusinessValidationError("Receipt is already verified.")
        rec.status = "Under Verification"
        rec.updated_at = utc_now_iso()
        db.commit()
        db.refresh(rec)
        return StockAndLubricantService._to_receipt(rec)

    @staticmethod
    def create_receipt(
        db: Session, user: AuthenticatedContext, data: FuelReceiptFormData
    ) -> FuelReceipt:
        verify_station_access(user, data.stationId, db)
        if data.expectedQuantity <= 0 or data.receivedQuantity < 0:
            raise BusinessValidationError("Quantities must be positive.")
        tank = (
            db.query(FuelTank)
            .filter(FuelTank.id == data.receivingTankId, FuelTank.station_id == data.stationId)
            .first()
        )
        sup = db.query(FuelSupplier).filter(FuelSupplier.id == data.supplierId).first()
        if not tank or not sup:
            raise BusinessValidationError("Invalid receiving tank or supplier.")
        ft = db.query(FuelType).filter(FuelType.id == tank.fuel_type_id).first()
        ft_dict = {
            "id": ft.id,
            "name": ft.name,
            "code": ft.code,
            "badgeVariant": ft.badge_variant,
        } if ft else {"id": tank.fuel_type_id, "name": "Fuel", "code": "MS", "badgeVariant": "petrol"}

        now = utc_now_iso()
        variance = round2(data.receivedQuantity - data.expectedQuantity)
        row = FuelReceiptModel(
            id=f"rec-{uuid.uuid4().hex[:8]}",
            organization_id=tank.organization_id,
            station_id=data.stationId,
            supplier_id=sup.id,
            supplier_name=sup.name,
            supplier_code=sup.code,
            delivery_number=data.deliveryNumber.strip(),
            tanker_number=data.tankerNumber.strip().upper(),
            driver_name=data.driverName,
            delivery_date=data.deliveryDate,
            receiving_tank_id=tank.id,
            fuel_type=ft_dict,
            expected_quantity=round2(data.expectedQuantity),
            received_quantity=round2(data.receivedQuantity),
            unit="Litres",
            variance=variance,
            status="Received",
            received_by=user.user_id,
            notes=data.notes,
            created_at=now,
            updated_at=now,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return StockAndLubricantService._to_receipt(row)

    @staticmethod
    def verify_receipt(
        db: Session,
        user: AuthenticatedContext,
        receipt_id: str,
        payload: FuelReceiptVerificationData,
    ) -> FuelReceipt:
        rec = db.query(FuelReceiptModel).filter(FuelReceiptModel.id == receipt_id).first()
        if not rec:
            raise NotFoundError("Fuel receipt not found.")
        verify_station_access(user, rec.station_id, db)
        if rec.status not in ("Received", "Under Verification", "Discrepancy"):
            raise BusinessValidationError(f"Receipt in status '{rec.status}' cannot be verified or returned.")

        now = utc_now_iso()
        if payload.action == "return":
            if not payload.returnReason:
                raise BusinessValidationError("Return reason is required.", field="returnReason")
            rec.status = "Returned"
            rec.returned_by = user.user_id
            rec.returned_at = now
            rec.return_reason = payload.returnReason
        else:
            rec.status = "Verified"
            rec.verified_by = user.user_id
            rec.verified_at = now

            # Atomically credit receiving tank inventory on verification
            inv = db.query(FuelInventoryModel).filter(FuelInventoryModel.tank_id == rec.receiving_tank_id).first()
            if inv:
                qty = float(rec.received_quantity)
                new_closing = round2(float(inv.closing_stock) + qty)
                inv.fuel_received = round2(float(inv.fuel_received) + qty)
                inv.closing_stock = new_closing
                pct, avail, st_status = _compute_stock_status(new_closing, float(inv.tank_capacity))
                inv.stock_level_percentage = pct
                inv.available_capacity = avail
                inv.stock_status = st_status
                inv.last_updated_at = now
                inv.updated_at = now

            db.add(
                InventoryMovementModel(
                    id=f"mov-{uuid.uuid4().hex[:8]}",
                    organization_id=rec.organization_id,
                    station_id=rec.station_id,
                    tank_id=rec.receiving_tank_id,
                    fuel_type=rec.fuel_type,
                    movement_type="RECEIPT",
                    quantity=float(rec.received_quantity),
                    unit="Litres",
                    reference_type="FUEL_RECEIPT",
                    reference_id=rec.id,
                    notes=f"Verified tanker delivery {rec.delivery_number}",
                    recorded_by=user.user_id,
                    recorded_at=now,
                    status="Completed",
                    created_at=now,
                )
            )

        rec.updated_at = now
        db.commit()
        db.refresh(rec)
        return StockAndLubricantService._to_receipt(rec)

    @staticmethod
    def flag_receipt_discrepancy(
        db: Session,
        user: AuthenticatedContext,
        receipt_id: str,
        payload: FuelReceiptDiscrepancyData,
    ) -> FuelReceipt:
        rec = db.query(FuelReceiptModel).filter(FuelReceiptModel.id == receipt_id).first()
        if not rec:
            raise NotFoundError("Fuel receipt not found.")
        verify_station_access(user, rec.station_id, db)
        rec.status = "Discrepancy"
        rec.discrepancy_reason = payload.discrepancyReason
        if payload.notes:
            rec.notes = payload.notes
        rec.updated_at = utc_now_iso()
        db.commit()
        db.refresh(rec)
        return StockAndLubricantService._to_receipt(rec)

    @staticmethod
    def get_receipt_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> FuelReceiptSummaryMetrics:
        rows = StockAndLubricantService.list_receipts(db, user, station_id=station_id)
        return FuelReceiptSummaryMetrics(
            totalDeliveries=len(rows),
            totalFuelReceived=round2(sum(r.receivedQuantity for r in rows)),
            pendingVerification=sum(1 for r in rows if r.status in ("Received", "Under Verification")),
            discrepancyDeliveries=sum(1 for r in rows if r.status == "Discrepancy"),
            verifiedDeliveries=sum(1 for r in rows if r.status == "Verified"),
        )

    # ------------------------------------------------------------------
    # DIP READINGS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_dip(r: DipReadingModel) -> DipReading:
        return DipReading(
            id=r.id,
            stationId=r.station_id,
            tankId=r.tank_id,
            tankNumber=r.tank_number,
            tankName=r.tank_name,
            fuelType=r.fuel_type,  # type: ignore[arg-type]
            readingDate=r.reading_date,
            readingType=r.reading_type,  # type: ignore[arg-type]
            dipLevelCm=float(r.dip_level_cm),
            waterLevelMm=float(r.water_level_mm),
            temperatureC=float(r.temperature_c) if r.temperature_c is not None else None,
            densityObserved=float(r.density_observed) if r.density_observed is not None else None,
            measuredVolumeLitres=float(r.measured_volume_litres),
            bookStockLitres=float(r.book_stock_litres),
            varianceLitres=float(r.variance_litres),
            variancePercent=float(r.variance_percent),
            varianceStatus=r.variance_status,  # type: ignore[arg-type]
            recordedBy=r.recorded_by,
            recordedByName=r.recorded_by_name,
            recordedAt=r.recorded_at,
            notes=r.notes,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_dip_readings(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        tank_id: Optional[str] = None,
        reading_type: Optional[str] = None,
        variance_status: Optional[str] = None,
        date: Optional[str] = None,
    ) -> list[DipReading]:
        verify_station_access(user, station_id, db)
        q = db.query(DipReadingModel).filter(DipReadingModel.station_id == station_id)
        if tank_id and tank_id != "ALL":
            q = q.filter(DipReadingModel.tank_id == tank_id)
        if reading_type and reading_type != "ALL":
            q = q.filter(DipReadingModel.reading_type == reading_type)
        if variance_status and variance_status != "ALL":
            q = q.filter(DipReadingModel.variance_status == variance_status)
        if date:
            q = q.filter(DipReadingModel.reading_date == date)
        rows = q.order_by(DipReadingModel.recorded_at.desc()).all()
        return [StockAndLubricantService._to_dip(r) for r in rows]

    @staticmethod
    def submit_dip_batch(
        db: Session, user: AuthenticatedContext, station_id: str, data: DailyDipBatchFormData
    ) -> list[DipReading]:
        verify_station_access(user, station_id, db)
        now = utc_now_iso()
        ft_map = {ft.id: ft for ft in db.query(FuelType).all()}
        results: list[DipReading] = []

        for entry in data.entries:
            tank = (
                db.query(FuelTank)
                .filter(FuelTank.id == entry.tankId, FuelTank.station_id == station_id)
                .first()
            )
            if not tank:
                continue
            inv = db.query(FuelInventoryModel).filter(FuelInventoryModel.tank_id == tank.id).first()
            book_stock = float(inv.closing_stock) if inv else float(tank.capacity) * 0.5
            measured = round2(entry.measuredVolumeLitres)
            variance = round2(measured - book_stock)
            variance_pct = round2((variance / book_stock) * 100) if book_stock > 0 else 0.0
            v_status = _compute_dip_variance_status(variance_pct, entry.waterLevelMm)
            ft = ft_map.get(tank.fuel_type_id)
            ft_dict = {
                "id": ft.id,
                "name": ft.name,
                "code": ft.code,
                "badgeVariant": ft.badge_variant,
            } if ft else {"id": tank.fuel_type_id, "name": "Fuel", "code": "MS", "badgeVariant": "petrol"}

            existing = (
                db.query(DipReadingModel)
                .filter(
                    DipReadingModel.station_id == station_id,
                    DipReadingModel.tank_id == tank.id,
                    DipReadingModel.reading_date == data.readingDate,
                    DipReadingModel.reading_type == data.readingType,
                )
                .first()
            )
            if existing:
                existing.dip_level_cm = round2(entry.dipLevelCm)
                existing.water_level_mm = round2(entry.waterLevelMm)
                existing.temperature_c = entry.temperatureC
                existing.density_observed = entry.densityObserved
                existing.measured_volume_litres = measured
                existing.book_stock_litres = book_stock
                existing.variance_litres = variance
                existing.variance_percent = variance_pct
                existing.variance_status = v_status
                existing.recorded_by = user.user_id
                existing.recorded_by_name = user.full_name
                existing.recorded_at = now
                existing.notes = entry.notes
                existing.updated_at = now
                results.append(StockAndLubricantService._to_dip(existing))
            else:
                row = DipReadingModel(
                    id=f"dip-{uuid.uuid4().hex[:8]}",
                    organization_id=tank.organization_id,
                    station_id=station_id,
                    tank_id=tank.id,
                    tank_number=tank.tank_number,
                    tank_name=tank.name,
                    fuel_type=ft_dict,
                    reading_date=data.readingDate,
                    reading_type=data.readingType,
                    dip_level_cm=round2(entry.dipLevelCm),
                    water_level_mm=round2(entry.waterLevelMm),
                    temperature_c=entry.temperatureC,
                    density_observed=entry.densityObserved,
                    measured_volume_litres=measured,
                    book_stock_litres=book_stock,
                    variance_litres=variance,
                    variance_percent=variance_pct,
                    variance_status=v_status,
                    recorded_by=user.user_id,
                    recorded_by_name=user.full_name,
                    recorded_at=now,
                    notes=entry.notes,
                    created_at=now,
                    updated_at=now,
                )
                db.add(row)
                results.append(StockAndLubricantService._to_dip(row))

        db.commit()
        return results

    @staticmethod
    def get_dip_summary(
        db: Session, user: AuthenticatedContext, station_id: str, date: Optional[str] = None
    ) -> DipReadingSummaryMetrics:
        target_date = date or today_iso()
        readings = StockAndLubricantService.list_dip_readings(
            db, user, station_id, date=target_date
        )
        tanks_count = (
            db.query(FuelTank)
            .filter(FuelTank.station_id == station_id, FuelTank.status == "Active")
            .count()
        )
        latest_by_tank = {}
        for r in readings:
            if r.tankId not in latest_by_tank:
                latest_by_tank[r.tankId] = r
        latest = list(latest_by_tank.values())
        return DipReadingSummaryMetrics(
            todayLoggedCount=len(latest),
            totalTanksCount=tanks_count,
            totalMeasuredVolume=round2(sum(r.measuredVolumeLitres for r in latest)),
            netVarianceLitres=round2(sum(r.varianceLitres for r in latest)),
            waterAlertCount=sum(1 for r in latest if r.waterLevelMm > 0),
        )

    # ------------------------------------------------------------------
    # LUBRICANTS CATALOG & SALES
    # ------------------------------------------------------------------
    @staticmethod
    def _to_lube_product(p: LubricantProductModel) -> LubricantProduct:
        return LubricantProduct(
            id=p.id,
            name=p.name,
            category=p.category,  # type: ignore[arg-type]
            subCategory=p.sub_category,
            gradeOrVariant=p.grade_or_variant,
            baseType=p.base_type,  # type: ignore[arg-type]
            vehicleApplication=p.vehicle_application,
            packOptions=p.pack_options or [],
            defaultPackId=p.default_pack_id,
        )

    @staticmethod
    def list_lubricant_catalog(db: Session, user: AuthenticatedContext) -> list[LubricantProduct]:
        q = db.query(LubricantProductModel).filter(LubricantProductModel.is_active.is_(True))
        if user.plane != "CONTROL":
            q = q.filter(LubricantProductModel.organization_id == user.organization_id)
        return [StockAndLubricantService._to_lube_product(p) for p in q.order_by(LubricantProductModel.name.asc()).all()]

    @staticmethod
    def upsert_lubricant_product(
        db: Session,
        user: AuthenticatedContext,
        data: LubricantCatalogInput,
        product_id: Optional[str] = None,
    ) -> LubricantProduct:
        org_id = user.organization_id or "dealer-01"
        name = data.name.strip()
        if not name:
            raise BusinessValidationError("Product name is required.", field="name")
        base_qty = data.netQuantity * 1000 if data.netUnit in ("L", "kg") else data.netQuantity
        base_unit = "g" if data.netUnit in ("g", "kg") else "ml"
        packs = [p.model_dump() for p in data.packOptions] if data.packOptions else [
            {
                "id": f"pack-{uuid.uuid4().hex[:6]}",
                "label": data.packLabel,
                "unitKind": data.unitKind,
                "unitLabel": data.unitLabel,
                "netQuantity": data.netQuantity,
                "netUnit": data.netUnit,
                "baseQuantity": base_qty,
                "baseUnit": base_unit,
                "defaultRate": data.defaultRate,
            }
        ]
        now = utc_now_iso()
        if product_id:
            p = (
                db.query(LubricantProductModel)
                .filter(
                    LubricantProductModel.id == product_id,
                    LubricantProductModel.organization_id == org_id,
                )
                .first()
            )
            if not p:
                raise NotFoundError("Lubricant product not found.")
            p.name = name
            p.category = data.category
            p.sub_category = data.subCategory
            p.grade_or_variant = data.gradeOrVariant
            p.vehicle_application = data.vehicleApplication
            p.pack_options = packs
            p.default_pack_id = packs[0]["id"]
            p.updated_at = now
            db.commit()
            db.refresh(p)
            return StockAndLubricantService._to_lube_product(p)

        if (
            db.query(LubricantProductModel)
            .filter(LubricantProductModel.organization_id == org_id, LubricantProductModel.name == name)
            .first()
        ):
            raise ConflictError(f"Lubricant product '{name}' already exists.", field="name")

        p = LubricantProductModel(
            id=f"lub-{uuid.uuid4().hex[:8]}",
            organization_id=org_id,
            name=name,
            category=data.category,
            sub_category=data.subCategory,
            grade_or_variant=data.gradeOrVariant,
            vehicle_application=data.vehicleApplication,
            pack_options=packs,
            default_pack_id=packs[0]["id"],
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        db.add(p)
        db.commit()
        db.refresh(p)
        return StockAndLubricantService._to_lube_product(p)

    @staticmethod
    def delete_lubricant_product(db: Session, user: AuthenticatedContext, product_id: str) -> None:
        q = db.query(LubricantProductModel).filter(LubricantProductModel.id == product_id)
        if user.plane != "CONTROL":
            q = q.filter(LubricantProductModel.organization_id == user.organization_id)
        p = q.first()
        if not p:
            raise NotFoundError("Lubricant product not found.")
        p.is_active = False
        p.updated_at = utc_now_iso()
        db.commit()

    @staticmethod
    def _to_lube_entry(r: LubricantSaleEntryModel) -> LubricantSaleEntry:
        return LubricantSaleEntry(
            id=r.id,
            stationId=r.station_id,
            shiftId=r.shift_id,
            shiftCode=r.shift_code,
            saleDate=r.sale_date,
            attendantId=r.attendant_id,
            attendantName=r.attendant_name,
            productId=r.product_id,
            productName=r.product_name,
            category=r.category,  # type: ignore[arg-type]
            subCategory=r.sub_category,
            gradeOrVariant=r.grade_or_variant,
            packOptionId=r.pack_option_id,
            packLabel=r.pack_label,
            unitKind=r.unit_kind,  # type: ignore[arg-type]
            unitLabel=r.unit_label,
            openingQty=float(r.opening_qty),
            closingQty=float(r.closing_qty),
            soldQty=float(r.sold_qty),
            basePerUnit=float(r.base_per_unit),
            baseUnit=r.base_unit,  # type: ignore[arg-type]
            totalBaseQuantity=float(r.total_base_quantity),
            unitRate=float(r.unit_rate),
            totalAmount=float(r.total_amount),
            notes=r.notes,
            status=r.status,  # type: ignore[arg-type]
            createdAt=r.created_at,
            updatedAt=r.updated_at,
            submittedAt=r.submitted_at,
            verifiedAt=r.verified_at,
            verifiedBy=r.verified_by,
            managerNotes=r.manager_notes,
        )

    @staticmethod
    def list_lubricant_entries(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        category: Optional[str] = None,
        status: Optional[str] = None,
        sale_date: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[LubricantSaleEntry]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(LubricantSaleEntryModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(LubricantSaleEntryModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(LubricantSaleEntryModel.station_id.in_(allowed))
        if category and category != "ALL":
            q = q.filter(LubricantSaleEntryModel.category == category)
        if status and status != "ALL":
            q = q.filter(LubricantSaleEntryModel.status == status)
        if sale_date:
            q = q.filter(LubricantSaleEntryModel.sale_date == sale_date)
        rows = q.order_by(LubricantSaleEntryModel.updated_at.desc()).all()
        if search:
            s = search.lower()
            rows = [
                r
                for r in rows
                if s in r.product_name.lower() or s in r.attendant_name.lower() or s in r.grade_or_variant.lower()
            ]
        return [StockAndLubricantService._to_lube_entry(r) for r in rows]

    @staticmethod
    def save_lubricant_batch(
        db: Session,
        user: AuthenticatedContext,
        inputs: list[LubricantSaleInput],
        submit_to_manager: bool,
    ) -> list[LubricantSaleEntry]:
        now = utc_now_iso()
        saved: list[LubricantSaleEntry] = []

        for item in inputs:
            verify_station_access(user, item.stationId, db)
            if item.openingQty < 0 or item.closingQty < 0:
                raise BusinessValidationError("Opening and closing quantities must be non-negative.")
            if item.closingQty > item.openingQty:
                raise BusinessValidationError(
                    f"Closing quantity ({item.closingQty}) cannot exceed opening quantity ({item.openingQty})."
                )
            if item.openingQty == 0 and item.closingQty == 0:
                continue

            st = db.query(Station).filter(Station.id == item.stationId).first()
            prod = db.query(LubricantProductModel).filter(LubricantProductModel.id == item.productId).first()
            if not st or not prod:
                raise NotFoundError(f"Station or lubricant product '{item.productId}' not found.")
            pack = next(
                (p for p in (prod.pack_options or []) if p.get("id") == item.packOptionId),
                (prod.pack_options or [None])[0],
            )
            if not pack:
                raise BusinessValidationError("Invalid packOptionId.")

            sold_qty = round2(item.openingQty - item.closingQty)
            base_per_unit = float(pack.get("baseQuantity", 1))
            total_base = round2(sold_qty * base_per_unit)
            unit_rate = float(item.unitRate if item.unitRate is not None else pack.get("defaultRate", 0))
            total_amount = round2(sold_qty * unit_rate)
            next_status = "Submitted" if submit_to_manager else (item.status or "Draft")

            existing = (
                db.query(LubricantSaleEntryModel)
                .filter(
                    LubricantSaleEntryModel.station_id == item.stationId,
                    LubricantSaleEntryModel.sale_date == item.saleDate,
                    LubricantSaleEntryModel.product_id == item.productId,
                    LubricantSaleEntryModel.pack_option_id == item.packOptionId,
                )
                .first()
            )
            if existing:
                existing.opening_qty = item.openingQty
                existing.closing_qty = item.closingQty
                existing.sold_qty = sold_qty
                existing.unit_rate = unit_rate
                existing.total_base_quantity = total_base
                existing.total_amount = total_amount
                existing.notes = item.notes
                existing.status = next_status
                existing.updated_at = now
                if submit_to_manager:
                    existing.submitted_at = now
                saved.append(StockAndLubricantService._to_lube_entry(existing))
            else:
                row = LubricantSaleEntryModel(
                    id=f"ls-{uuid.uuid4().hex[:8]}",
                    organization_id=st.organization_id,
                    station_id=item.stationId,
                    shift_id=item.shiftId,
                    shift_code=item.shiftCode,
                    sale_date=item.saleDate,
                    attendant_id=user.user_id,
                    attendant_name=user.full_name,
                    product_id=prod.id,
                    product_name=prod.name,
                    category=prod.category,
                    sub_category=prod.sub_category,
                    grade_or_variant=prod.grade_or_variant,
                    pack_option_id=pack["id"],
                    pack_label=pack["label"],
                    unit_kind=pack["unitKind"],
                    unit_label=pack["unitLabel"],
                    opening_qty=item.openingQty,
                    closing_qty=item.closingQty,
                    sold_qty=sold_qty,
                    base_per_unit=base_per_unit,
                    base_unit=pack["baseUnit"],
                    total_base_quantity=total_base,
                    unit_rate=unit_rate,
                    total_amount=total_amount,
                    notes=item.notes,
                    status=next_status,
                    created_at=now,
                    updated_at=now,
                    submitted_at=now if submit_to_manager else None,
                )
                db.add(row)
                saved.append(StockAndLubricantService._to_lube_entry(row))

        db.commit()
        return saved

    @staticmethod
    def verify_lubricant_entry(
        db: Session,
        user: AuthenticatedContext,
        entry_id: str,
        approve: bool,
        manager_notes: Optional[str] = None,
    ) -> LubricantSaleEntry:
        row = db.query(LubricantSaleEntryModel).filter(LubricantSaleEntryModel.id == entry_id).first()
        if not row:
            raise NotFoundError("Lubricant sale entry not found.")
        verify_station_access(user, row.station_id, db)
        now = utc_now_iso()
        if approve:
            row.status = "Verified"
            row.verified_at = now
            row.verified_by = user.full_name
        else:
            if not manager_notes:
                raise BusinessValidationError("Manager notes required when returning entry.", field="managerNotes")
            row.status = "Returned"
        if manager_notes is not None:
            row.manager_notes = manager_notes
        row.updated_at = now
        db.commit()
        db.refresh(row)
        return StockAndLubricantService._to_lube_entry(row)

    @staticmethod
    def verify_all_lubricants(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> int:
        verify_station_access(user, station_id, db)
        rows = (
            db.query(LubricantSaleEntryModel)
            .filter(
                LubricantSaleEntryModel.station_id == station_id,
                LubricantSaleEntryModel.status == "Submitted",
            )
            .all()
        )
        now = utc_now_iso()
        for r in rows:
            r.status = "Verified"
            r.verified_at = now
            r.verified_by = user.full_name
            r.updated_at = now
        db.commit()
        return len(rows)

    @staticmethod
    def delete_lubricant_entry(
        db: Session, user: AuthenticatedContext, entry_id: str
    ) -> None:
        row = db.query(LubricantSaleEntryModel).filter(LubricantSaleEntryModel.id == entry_id).first()
        if not row:
            raise NotFoundError("Lubricant sale entry not found.")
        verify_station_access(user, row.station_id, db)
        if row.status == "Verified":
            raise BusinessValidationError("Verified lubricant entries cannot be deleted.")
        db.delete(row)
        db.commit()

    @staticmethod
    def get_lubricant_summary(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        sale_date: Optional[str] = None,
    ) -> LubricantSummaryMetrics:
        entries = StockAndLubricantService.list_lubricant_entries(
            db, user, station_id=station_id, sale_date=sale_date
        )
        cats = [
            "Engine Oils",
            "Gear & Transmission Fluids",
            "Coolants & Brake Fluids",
            "Grease",
            "Emission & Maintenance Fluids",
        ]
        cat_totals = {c: {"units": 0.0, "revenue": 0.0} for c in cats}
        for e in entries:
            if e.category in cat_totals:
                cat_totals[e.category]["units"] += e.soldQty
                cat_totals[e.category]["revenue"] = round2(
                    cat_totals[e.category]["revenue"] + e.totalAmount
                )

        return LubricantSummaryMetrics(
            totalEntries=len(entries),
            totalOpeningQty=round2(sum(e.openingQty for e in entries)),
            totalClosingQty=round2(sum(e.closingQty for e in entries)),
            totalSoldQty=round2(sum(e.soldQty for e in entries)),
            totalLiquidMl=round2(sum(e.totalBaseQuantity for e in entries if e.baseUnit == "ml")),
            totalGreaseGrams=round2(sum(e.totalBaseQuantity for e in entries if e.baseUnit == "g")),
            totalPacketsSold=round2(sum(e.soldQty for e in entries if e.unitKind == "packets")),
            totalRevenue=round2(sum(e.totalAmount for e in entries)),
            pendingVerificationCount=sum(1 for e in entries if e.status == "Submitted"),
            verifiedCount=sum(1 for e in entries if e.status == "Verified"),
            returnedCount=sum(1 for e in entries if e.status == "Returned"),
            draftCount=sum(1 for e in entries if e.status == "Draft"),
            categoryTotals=cat_totals,  # type: ignore[arg-type]
        )
