from sqlalchemy import Boolean, CheckConstraint, ForeignKey, Integer, JSON, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


# Existing Supabase table 1: fuel_prices
class FuelPriceModel(Base):
    __tablename__ = "fuel_prices"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="Litres")
    current_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    previous_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    price_change: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    effective_from: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_by: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_by_name: Mapped[str] = mapped_column(String(150), nullable=False)
    reference_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


# Existing Supabase table 2: fuel_price_revisions
class FuelPriceRevisionModel(Base):
    __tablename__ = "fuel_price_revisions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="Litres")
    old_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    new_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    change_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    change_percent: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    effective_from: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_by: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_by_name: Mapped[str] = mapped_column(String(150), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False, index=True)


# Existing Supabase table 3: shifts
class ShiftModel(Base):
    __tablename__ = "shifts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shift_code: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    shift_date: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    start_time: Mapped[str] = mapped_column(String(16), nullable=False)
    end_time: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Scheduled", index=True)
    manager_id: Mapped[str] = mapped_column(String(64), nullable=False)
    attendant_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)
    started_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    submitted_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    verified_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    closed_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    cancelled_at: Mapped[str | None] = mapped_column(String(64), nullable=True)


# Existing Supabase table 4: meter_readings
class MeterReadingModel(Base):
    __tablename__ = "meter_readings"
    __table_args__ = (
        UniqueConstraint("shift_id", "nozzle_id", "reading_type", name="uq_meter_shift_nozzle_type"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shift_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("shifts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    dispenser_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    nozzle_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    reading_type: Mapped[str] = mapped_column(String(16), nullable=False)
    reading_value: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    recorded_at: Mapped[str] = mapped_column(String(64), nullable=False)
    recorded_by: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Draft", index=True)
    verified_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    verified_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    return_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class FuelDispensingRecordModel(Base):
    __tablename__ = "fuel_dispensing_records"
    __table_args__ = (
        UniqueConstraint("shift_id", "dispenser_id", "nozzle_id", name="uq_dispensing_shift_nozzle"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shift_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("shifts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    dispenser_id: Mapped[str] = mapped_column(String(64), nullable=False)
    nozzle_id: Mapped[str] = mapped_column(String(64), nullable=False)
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    opening_meter_reading_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    closing_meter_reading_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    opening_reading_value: Mapped[float | None] = mapped_column(Numeric(14, 2), nullable=True)
    closing_reading_value: Mapped[float | None] = mapped_column(Numeric(14, 2), nullable=True)
    dispensed_quantity: Mapped[float | None] = mapped_column(Numeric(14, 2), nullable=True)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="Litres")
    rate_per_unit: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    gross_amount: Mapped[float | None] = mapped_column(Numeric(14, 2), nullable=True)
    recorded_by: Mapped[str] = mapped_column(String(64), nullable=False)
    recorded_at: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Draft", index=True)
    reviewed_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    reviewed_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    review_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class SaleRecordModel(Base):
    __tablename__ = "sale_records"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shift_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("shifts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    dispenser_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    nozzle_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    fuel_dispensing_record_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    quantity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="Litres")
    rate_per_unit: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    amount: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    payment_method: Mapped[str] = mapped_column(String(16), nullable=False)
    recorded_by: Mapped[str] = mapped_column(String(64), nullable=False)
    recorded_at: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Submitted", index=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


# Existing Supabase table 5: payment_reconciliations
class PaymentReconciliationModel(Base):
    __tablename__ = "payment_reconciliations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=True, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shift_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("shifts.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    expected_amount: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    recorded_amount: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    variance: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)
    payment_breakdown: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    sales_record_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    attachments: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Draft", index=True)
    recorded_by: Mapped[str] = mapped_column(String(64), nullable=False)
    reconciled_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    reconciled_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    return_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class FuelInventoryModel(Base):
    __tablename__ = "fuel_inventories"
    __table_args__ = (CheckConstraint("closing_stock >= 0", name="ck_inventory_closing_non_negative"),)

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tank_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_tanks.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    opening_stock: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    fuel_received: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)
    fuel_dispensed: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)
    adjustments: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)
    closing_stock: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    tank_capacity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    available_capacity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    stock_level_percentage: Mapped[float] = mapped_column(Numeric(6, 2), nullable=False)
    stock_status: Mapped[str] = mapped_column(String(32), nullable=False, default="Normal")
    last_updated_at: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class InventoryMovementModel(Base):
    __tablename__ = "inventory_movements"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tank_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_tanks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    movement_type: Mapped[str] = mapped_column(String(32), nullable=False)
    quantity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="Litres")
    reference_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    reference_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    reason: Mapped[str | None] = mapped_column(String(100), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    recorded_by: Mapped[str] = mapped_column(String(64), nullable=False)
    recorded_at: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Completed")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class InventoryAdjustmentModel(Base):
    __tablename__ = "inventory_adjustments"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tank_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_tanks.id", ondelete="CASCADE"), nullable=False
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    adjustment_quantity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    reason: Mapped[str] = mapped_column(String(64), nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Pending")
    requested_by: Mapped[str] = mapped_column(String(64), nullable=False)
    requested_at: Mapped[str] = mapped_column(String(64), nullable=False)
    reviewed_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    reviewed_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    review_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class FuelReceiptModel(Base):
    __tablename__ = "fuel_receipts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    supplier_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_suppliers.id", ondelete="RESTRICT"), nullable=False
    )
    supplier_name: Mapped[str] = mapped_column(String(200), nullable=False)
    supplier_code: Mapped[str] = mapped_column(String(64), nullable=False)
    delivery_number: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    tanker_number: Mapped[str] = mapped_column(String(64), nullable=False)
    driver_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    delivery_date: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    receiving_tank_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_tanks.id", ondelete="RESTRICT"), nullable=False
    )
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    expected_quantity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    received_quantity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="Litres")
    variance: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Received", index=True)
    received_by: Mapped[str] = mapped_column(String(64), nullable=False)
    verified_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    verified_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    returned_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    returned_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    return_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    discrepancy_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class DipReadingModel(Base):
    __tablename__ = "dip_readings"
    __table_args__ = (
        UniqueConstraint("station_id", "tank_id", "reading_date", "reading_type", name="uq_dip_station_tank_date_type"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tank_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_tanks.id", ondelete="CASCADE"), nullable=False
    )
    tank_number: Mapped[str] = mapped_column(String(64), nullable=False)
    tank_name: Mapped[str] = mapped_column(String(150), nullable=False)
    fuel_type: Mapped[dict] = mapped_column(JSON, nullable=False)
    reading_date: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    reading_type: Mapped[str] = mapped_column(String(24), nullable=False)
    dip_level_cm: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    water_level_mm: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    temperature_c: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)
    density_observed: Mapped[float | None] = mapped_column(Numeric(8, 3), nullable=True)
    measured_volume_litres: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    book_stock_litres: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    variance_litres: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    variance_percent: Mapped[float] = mapped_column(Numeric(8, 2), nullable=False)
    variance_status: Mapped[str] = mapped_column(String(24), nullable=False)
    recorded_by: Mapped[str] = mapped_column(String(64), nullable=False)
    recorded_by_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    recorded_at: Mapped[str] = mapped_column(String(64), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class LubricantProductModel(Base):
    __tablename__ = "lubricant_products"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    sub_category: Mapped[str] = mapped_column(String(100), nullable=False)
    grade_or_variant: Mapped[str] = mapped_column(String(64), nullable=False)
    base_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    vehicle_application: Mapped[str] = mapped_column(String(200), nullable=False)
    pack_options: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    default_pack_id: Mapped[str] = mapped_column(String(64), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class LubricantSaleEntryModel(Base):
    __tablename__ = "lubricant_sales"
    __table_args__ = (
        UniqueConstraint("station_id", "sale_date", "product_id", "pack_option_id", name="uq_lube_sale_day_pack"),
        CheckConstraint("closing_qty >= 0 AND closing_qty <= opening_qty", name="ck_lube_qty_bounds"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    shift_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    shift_code: Mapped[str] = mapped_column(String(64), nullable=False)
    sale_date: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    attendant_id: Mapped[str] = mapped_column(String(64), nullable=False)
    attendant_name: Mapped[str] = mapped_column(String(150), nullable=False)
    product_id: Mapped[str] = mapped_column(String(64), nullable=False)
    product_name: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    sub_category: Mapped[str] = mapped_column(String(100), nullable=False)
    grade_or_variant: Mapped[str] = mapped_column(String(64), nullable=False)
    pack_option_id: Mapped[str] = mapped_column(String(64), nullable=False)
    pack_label: Mapped[str] = mapped_column(String(100), nullable=False)
    unit_kind: Mapped[str] = mapped_column(String(32), nullable=False)
    unit_label: Mapped[str] = mapped_column(String(32), nullable=False)
    opening_qty: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    closing_qty: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    sold_qty: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    base_per_unit: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    base_unit: Mapped[str] = mapped_column(String(8), nullable=False)
    total_base_quantity: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    unit_rate: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    total_amount: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Draft", index=True)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)
    submitted_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    verified_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    verified_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    manager_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
