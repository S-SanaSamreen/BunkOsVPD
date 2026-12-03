from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class FuelType(Base):
    __tablename__ = "fuel_types"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    badge_variant: Mapped[str] = mapped_column(String(32), nullable=False)


class FuelDispenser(Base):
    __tablename__ = "fuel_dispensers"
    __table_args__ = (
        UniqueConstraint("station_id", "dispenser_number", name="uq_dispenser_station_num"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    dispenser_number: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    make_model: Mapped[str | None] = mapped_column(String(150), nullable=True)
    operating_status: Mapped[str] = mapped_column(String(32), nullable=False, default="Open")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Active")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class FuelNozzle(Base):
    __tablename__ = "fuel_nozzles"
    __table_args__ = (
        UniqueConstraint("dispenser_id", "nozzle_number", name="uq_nozzle_dispenser_num"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    dispenser_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_dispensers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    nozzle_number: Mapped[str] = mapped_column(String(64), nullable=False)
    fuel_type_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_types.id", ondelete="RESTRICT"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Active")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class FuelTank(Base):
    __tablename__ = "fuel_tanks"
    __table_args__ = (UniqueConstraint("station_id", "tank_number", name="uq_tank_station_num"),)

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    station_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("stations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tank_number: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    fuel_type_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("fuel_types.id", ondelete="RESTRICT"), nullable=False
    )
    operating_status: Mapped[str] = mapped_column(String(32), nullable=False, default="Open")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Active")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)


class FuelSupplier(Base):
    __tablename__ = "fuel_suppliers"
    __table_args__ = (
        UniqueConstraint("organization_id", "code", name="uq_supplier_org_code"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(64), nullable=False)
    contact_person: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str] = mapped_column(String(40), nullable=False)
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Active")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)
