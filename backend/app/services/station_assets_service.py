import re
import uuid
from typing import Optional

from sqlalchemy.orm import Session

from app.core.exceptions import BusinessValidationError, ConflictError, NotFoundError
from app.core.security import hash_password
from app.models.assets import FuelDispenser, FuelNozzle, FuelSupplier, FuelTank, FuelType
from app.models.core import Organization, Station, UserProfile, UserStationAssignment
from app.permissions.rbac import AuthenticatedContext, get_allowed_station_ids, verify_station_access
from app.schemas.assets import (
    DispenserFormData,
    DispenserSummaryMetrics,
    FuelDispenser as FuelDispenserSchema,
    FuelNozzle as FuelNozzleSchema,
    FuelSupplier as FuelSupplierSchema,
    FuelTank as FuelTankSchema,
    NozzleFormData,
    SupplierFormData,
    SupplierSummaryMetrics,
    TankFormData,
    TankSummaryMetrics,
)
from app.schemas.common import FuelTypeRef
from app.schemas.core import (
    FuelStation,
    FuelStationSummary,
    ManagedUser,
    StationFormData,
    StationSummaryMetrics,
    UserFormData,
    UserSummaryMetrics,
)
from app.utils.helpers import utc_now_iso


def _ft_ref(ft: FuelType) -> FuelTypeRef:
    return FuelTypeRef(id=ft.id, name=ft.name, code=ft.code, badgeVariant=ft.badge_variant)  # type: ignore[arg-type]


class StationAssetsService:
    # ------------------------------------------------------------------
    # STATIONS
    # ------------------------------------------------------------------
    @staticmethod
    def list_station_summaries(db: Session, user: AuthenticatedContext) -> list[FuelStationSummary]:
        allowed_ids = get_allowed_station_ids(user, db)
        q = db.query(Station)
        if allowed_ids is not None:
            if not allowed_ids:
                return []
            q = q.filter(Station.id.in_(allowed_ids))
        stations = q.order_by(Station.name.asc()).all()
        org_map = {o.id: o.contact_person for o in db.query(Organization).all()}
        out: list[FuelStationSummary] = []
        for s in stations:
            out.append(
                FuelStationSummary(
                    id=s.id,
                    name=s.name,
                    code=s.code,
                    location=f"{s.city}, {s.state}",
                    dealerId=s.organization_id,
                    dealerName=org_map.get(s.organization_id, "Dealer"),
                    status=s.status,  # type: ignore[arg-type]
                    dispenserCount=db.query(FuelDispenser).filter(FuelDispenser.station_id == s.id).count(),
                    nozzleCount=db.query(FuelNozzle).filter(FuelNozzle.station_id == s.id).count(),
                    tankCount=db.query(FuelTank).filter(FuelTank.station_id == s.id).count(),
                )
            )
        return out

    @staticmethod
    def _to_station(db: Session, s: Station) -> FuelStation:
        org = db.query(Organization).filter(Organization.id == s.organization_id).first()
        return FuelStation(
            id=s.id,
            name=s.name,
            code=s.code,
            dealerId=s.organization_id,
            dealerName=org.contact_person if org else None,
            zoneId=s.zone_id,
            status=s.status,  # type: ignore[arg-type]
            operatingStatus=s.operating_status,  # type: ignore[arg-type]
            address=s.address,
            city=s.city,
            state=s.state,
            postalCode=s.postal_code,
            phone=s.phone,
            email=s.email,
            timezone=s.timezone,
            dispenserCount=db.query(FuelDispenser).filter(FuelDispenser.station_id == s.id).count(),
            nozzleCount=db.query(FuelNozzle).filter(FuelNozzle.station_id == s.id).count(),
            tankCount=db.query(FuelTank).filter(FuelTank.station_id == s.id).count(),
            createdAt=s.created_at,
            updatedAt=s.updated_at,
        )

    @staticmethod
    def list_stations(
        db: Session,
        user: AuthenticatedContext,
        status: Optional[str] = None,
        city: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[FuelStation]:
        allowed_ids = get_allowed_station_ids(user, db)
        q = db.query(Station)
        if allowed_ids is not None:
            if not allowed_ids:
                return []
            q = q.filter(Station.id.in_(allowed_ids))
        if status and status != "ALL":
            q = q.filter(Station.status == status)
        if city:
            q = q.filter(Station.city.ilike(f"%{city}%"))
        rows = q.order_by(Station.name.asc()).all()
        if search:
            s = search.lower()
            rows = [
                r
                for r in rows
                if s in r.name.lower() or s in r.code.lower() or s in r.city.lower()
            ]
        return [StationAssetsService._to_station(db, r) for r in rows]

    @staticmethod
    def get_station(db: Session, user: AuthenticatedContext, station_id: str) -> FuelStation:
        verify_station_access(user, station_id, db)
        s = db.query(Station).filter(Station.id == station_id).first()
        if not s:
            raise NotFoundError("Station not found.")
        return StationAssetsService._to_station(db, s)

    @staticmethod
    def create_station(
        db: Session, user: AuthenticatedContext, data: StationFormData
    ) -> FuelStation:
        org_id = user.organization_id or "dealer-01"
        code = data.code.strip().upper()
        exists = (
            db.query(Station)
            .filter(Station.organization_id == org_id, Station.code == code)
            .first()
        )
        if exists:
            raise ConflictError(f"Station code '{code}' already exists.", field="code")
        now = utc_now_iso()
        s = Station(
            id=f"stn-{uuid.uuid4().hex[:6]}",
            organization_id=org_id,
            zone_id=data.zoneId,
            name=data.name.strip(),
            code=code,
            status=data.status or "Active",
            operating_status=data.operatingStatus or "Open",
            address=data.address.strip(),
            city=data.city.strip(),
            state=data.state.strip(),
            postal_code=data.postalCode.strip(),
            phone=data.phone.strip(),
            email=data.email,
            timezone="Asia/Kolkata",
            created_at=now,
            updated_at=now,
        )
        db.add(s)
        db.commit()
        db.refresh(s)
        return StationAssetsService._to_station(db, s)

    @staticmethod
    def update_station(
        db: Session, user: AuthenticatedContext, station_id: str, data: StationFormData
    ) -> FuelStation:
        verify_station_access(user, station_id, db)
        s = db.query(Station).filter(Station.id == station_id).first()
        if not s:
            raise NotFoundError("Station not found.")
        code = data.code.strip().upper()
        conflict = (
            db.query(Station)
            .filter(Station.organization_id == s.organization_id, Station.code == code, Station.id != station_id)
            .first()
        )
        if conflict:
            raise ConflictError(f"Station code '{code}' is already in use.", field="code")
        s.name = data.name.strip()
        s.code = code
        s.address = data.address.strip()
        s.city = data.city.strip()
        s.state = data.state.strip()
        s.postal_code = data.postalCode.strip()
        s.phone = data.phone.strip()
        s.email = data.email
        if data.zoneId is not None:
            s.zone_id = data.zoneId
        if data.operatingStatus:
            s.operating_status = data.operatingStatus
        if data.status:
            s.status = data.status
        s.updated_at = utc_now_iso()
        db.commit()
        db.refresh(s)
        return StationAssetsService._to_station(db, s)

    @staticmethod
    def update_station_status(
        db: Session, user: AuthenticatedContext, station_id: str, status: str
    ) -> FuelStation:
        verify_station_access(user, station_id, db)
        s = db.query(Station).filter(Station.id == station_id).first()
        if not s:
            raise NotFoundError("Station not found.")
        s.status = status
        s.operating_status = "Closed" if status == "Inactive" else "Open"
        s.updated_at = utc_now_iso()
        db.commit()
        db.refresh(s)
        return StationAssetsService._to_station(db, s)

    @staticmethod
    def get_station_summary(db: Session, user: AuthenticatedContext) -> StationSummaryMetrics:
        stations = StationAssetsService.list_stations(db, user)
        return StationSummaryMetrics(
            totalStations=len(stations),
            activeStations=sum(1 for s in stations if s.status == "Active"),
            inactiveStations=sum(1 for s in stations if s.status == "Inactive"),
            totalDispensers=sum(s.dispenserCount for s in stations),
            totalTanks=sum(s.tankCount for s in stations),
        )

    # ------------------------------------------------------------------
    # FUEL TYPES
    # ------------------------------------------------------------------
    @staticmethod
    def list_fuel_types(db: Session) -> list[FuelTypeRef]:
        return [_ft_ref(ft) for ft in db.query(FuelType).all()]

    # ------------------------------------------------------------------
    # DISPENSERS & NOZZLES
    # ------------------------------------------------------------------
    @staticmethod
    def _to_dispenser(db: Session, d: FuelDispenser) -> FuelDispenserSchema:
        ft_map = {ft.id: _ft_ref(ft) for ft in db.query(FuelType).all()}
        nozzles = (
            db.query(FuelNozzle)
            .filter(FuelNozzle.dispenser_id == d.id)
            .order_by(FuelNozzle.nozzle_number.asc())
            .all()
        )
        n_schemas = [
            FuelNozzleSchema(
                id=n.id,
                stationId=n.station_id,
                dispenserId=n.dispenser_id,
                nozzleNumber=n.nozzle_number,
                fuelType=ft_map[n.fuel_type_id],
                status=n.status,  # type: ignore[arg-type]
                createdAt=n.created_at,
                updatedAt=n.updated_at,
            )
            for n in nozzles
            if n.fuel_type_id in ft_map
        ]
        return FuelDispenserSchema(
            id=d.id,
            stationId=d.station_id,
            dispenserNumber=d.dispenser_number,
            name=d.name,
            makeModel=d.make_model,
            operatingStatus=d.operating_status,  # type: ignore[arg-type]
            status=d.status,  # type: ignore[arg-type]
            nozzles=n_schemas,
            nozzleCount=len(n_schemas),
            createdAt=d.created_at,
            updatedAt=d.updated_at,
        )

    @staticmethod
    def list_dispensers(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[FuelDispenserSchema]:
        verify_station_access(user, station_id, db)
        q = db.query(FuelDispenser).filter(FuelDispenser.station_id == station_id)
        if status and status != "ALL":
            q = q.filter(FuelDispenser.status == status)
        rows = q.order_by(FuelDispenser.dispenser_number.asc()).all()
        items = [StationAssetsService._to_dispenser(db, r) for r in rows]
        if search:
            s = search.lower()
            items = [
                d
                for d in items
                if s in d.dispenserNumber.lower()
                or s in d.name.lower()
                or (d.makeModel and s in d.makeModel.lower())
                or any(s in n.nozzleNumber.lower() for n in d.nozzles)
            ]
        return items

    @staticmethod
    def create_dispenser(
        db: Session, user: AuthenticatedContext, station_id: str, data: DispenserFormData
    ) -> FuelDispenserSchema:
        verify_station_access(user, station_id, db)
        st = db.query(Station).filter(Station.id == station_id).first()
        if not st:
            raise NotFoundError("Station not found.")
        num = data.dispenserNumber.strip().upper()
        if (
            db.query(FuelDispenser)
            .filter(FuelDispenser.station_id == station_id, FuelDispenser.dispenser_number == num)
            .first()
        ):
            raise ConflictError(f"Dispenser number '{num}' already exists on this station.", field="dispenserNumber")
        now = utc_now_iso()
        d = FuelDispenser(
            id=f"dsp-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id,
            station_id=station_id,
            dispenser_number=num,
            name=data.name.strip(),
            make_model=data.makeModel,
            operating_status=data.operatingStatus,
            status=data.status,
            created_at=now,
            updated_at=now,
        )
        db.add(d)
        db.commit()
        db.refresh(d)
        return StationAssetsService._to_dispenser(db, d)

    @staticmethod
    def update_dispenser(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        dispenser_id: str,
        data: DispenserFormData,
    ) -> FuelDispenserSchema:
        verify_station_access(user, station_id, db)
        d = (
            db.query(FuelDispenser)
            .filter(FuelDispenser.id == dispenser_id, FuelDispenser.station_id == station_id)
            .first()
        )
        if not d:
            raise NotFoundError("Dispenser not found.")
        num = data.dispenserNumber.strip().upper()
        if (
            db.query(FuelDispenser)
            .filter(
                FuelDispenser.station_id == station_id,
                FuelDispenser.dispenser_number == num,
                FuelDispenser.id != dispenser_id,
            )
            .first()
        ):
            raise ConflictError(f"Dispenser number '{num}' already exists.", field="dispenserNumber")
        d.dispenser_number = num
        d.name = data.name.strip()
        d.make_model = data.makeModel
        d.operating_status = data.operatingStatus
        d.status = data.status
        d.updated_at = utc_now_iso()
        db.commit()
        db.refresh(d)
        return StationAssetsService._to_dispenser(db, d)

    @staticmethod
    def update_dispenser_status(
        db: Session, user: AuthenticatedContext, station_id: str, dispenser_id: str, status: str
    ) -> FuelDispenserSchema:
        verify_station_access(user, station_id, db)
        d = (
            db.query(FuelDispenser)
            .filter(FuelDispenser.id == dispenser_id, FuelDispenser.station_id == station_id)
            .first()
        )
        if not d:
            raise NotFoundError("Dispenser not found.")
        d.status = status
        d.operating_status = "Closed" if status == "Inactive" else "Open"
        d.updated_at = utc_now_iso()
        db.commit()
        db.refresh(d)
        return StationAssetsService._to_dispenser(db, d)

    @staticmethod
    def add_nozzle(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        dispenser_id: str,
        data: NozzleFormData,
    ) -> FuelNozzleSchema:
        verify_station_access(user, station_id, db)
        d = (
            db.query(FuelDispenser)
            .filter(FuelDispenser.id == dispenser_id, FuelDispenser.station_id == station_id)
            .first()
        )
        if not d:
            raise NotFoundError("Dispenser not found.")
        ft = db.query(FuelType).filter(FuelType.id == data.fuelTypeId).first()
        if not ft:
            raise BusinessValidationError("Invalid fuelTypeId.", field="fuelTypeId")
        num = data.nozzleNumber.strip().upper()
        if (
            db.query(FuelNozzle)
            .filter(FuelNozzle.dispenser_id == dispenser_id, FuelNozzle.nozzle_number == num)
            .first()
        ):
            raise ConflictError(f"Nozzle '{num}' already exists on this dispenser.", field="nozzleNumber")
        now = utc_now_iso()
        n = FuelNozzle(
            id=f"nz-{uuid.uuid4().hex[:8]}",
            organization_id=d.organization_id,
            station_id=station_id,
            dispenser_id=dispenser_id,
            nozzle_number=num,
            fuel_type_id=ft.id,
            status=data.status,
            created_at=now,
            updated_at=now,
        )
        db.add(n)
        db.commit()
        db.refresh(n)
        return FuelNozzleSchema(
            id=n.id,
            stationId=n.station_id,
            dispenserId=n.dispenser_id,
            nozzleNumber=n.nozzle_number,
            fuelType=_ft_ref(ft),
            status=n.status,  # type: ignore[arg-type]
            createdAt=n.created_at,
            updatedAt=n.updated_at,
        )

    @staticmethod
    def update_nozzle(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        dispenser_id: str,
        nozzle_id: str,
        data: NozzleFormData,
    ) -> FuelNozzleSchema:
        verify_station_access(user, station_id, db)
        n = (
            db.query(FuelNozzle)
            .filter(
                FuelNozzle.id == nozzle_id,
                FuelNozzle.dispenser_id == dispenser_id,
                FuelNozzle.station_id == station_id,
            )
            .first()
        )
        if not n:
            raise NotFoundError("Nozzle not found.")
        ft = db.query(FuelType).filter(FuelType.id == data.fuelTypeId).first()
        if not ft:
            raise BusinessValidationError("Invalid fuelTypeId.", field="fuelTypeId")
        num = data.nozzleNumber.strip().upper()
        if (
            db.query(FuelNozzle)
            .filter(
                FuelNozzle.dispenser_id == dispenser_id,
                FuelNozzle.nozzle_number == num,
                FuelNozzle.id != nozzle_id,
            )
            .first()
        ):
            raise ConflictError(f"Nozzle '{num}' already exists on this dispenser.", field="nozzleNumber")
        n.nozzle_number = num
        n.fuel_type_id = ft.id
        n.status = data.status
        n.updated_at = utc_now_iso()
        db.commit()
        db.refresh(n)
        return FuelNozzleSchema(
            id=n.id,
            stationId=n.station_id,
            dispenserId=n.dispenser_id,
            nozzleNumber=n.nozzle_number,
            fuelType=_ft_ref(ft),
            status=n.status,  # type: ignore[arg-type]
            createdAt=n.created_at,
            updatedAt=n.updated_at,
        )

    @staticmethod
    def update_nozzle_status(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        dispenser_id: str,
        nozzle_id: str,
        status: str,
    ) -> FuelNozzleSchema:
        verify_station_access(user, station_id, db)
        n = (
            db.query(FuelNozzle)
            .filter(
                FuelNozzle.id == nozzle_id,
                FuelNozzle.dispenser_id == dispenser_id,
                FuelNozzle.station_id == station_id,
            )
            .first()
        )
        if not n:
            raise NotFoundError("Nozzle not found.")
        ft = db.query(FuelType).filter(FuelType.id == n.fuel_type_id).first()
        n.status = status
        n.updated_at = utc_now_iso()
        db.commit()
        db.refresh(n)
        return FuelNozzleSchema(
            id=n.id,
            stationId=n.station_id,
            dispenserId=n.dispenser_id,
            nozzleNumber=n.nozzle_number,
            fuelType=_ft_ref(ft),  # type: ignore[arg-type]
            status=n.status,  # type: ignore[arg-type]
            createdAt=n.created_at,
            updatedAt=n.updated_at,
        )

    @staticmethod
    def get_dispenser_summary(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> DispenserSummaryMetrics:
        dispensers = StationAssetsService.list_dispensers(db, user, station_id)
        all_nozzles = [n for d in dispensers for n in d.nozzles]
        return DispenserSummaryMetrics(
            totalDispensers=len(dispensers),
            activeDispensers=sum(1 for d in dispensers if d.status == "Active"),
            inactiveDispensers=sum(1 for d in dispensers if d.status == "Inactive"),
            totalNozzles=len(all_nozzles),
            activeNozzles=sum(1 for n in all_nozzles if n.status == "Active"),
            inactiveNozzles=sum(1 for n in all_nozzles if n.status == "Inactive"),
        )

    # ------------------------------------------------------------------
    # TANKS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_tank(t: FuelTank, ft: FuelType) -> FuelTankSchema:
        return FuelTankSchema(
            id=t.id,
            stationId=t.station_id,
            tankNumber=t.tank_number,
            name=t.name,
            capacity=t.capacity,
            fuelType=_ft_ref(ft),
            operatingStatus=t.operating_status,  # type: ignore[arg-type]
            status=t.status,  # type: ignore[arg-type]
            createdAt=t.created_at,
            updatedAt=t.updated_at,
        )

    @staticmethod
    def list_tanks(
        db: Session,
        user: AuthenticatedContext,
        station_id: str,
        status: Optional[str] = None,
        fuel_type_id: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[FuelTankSchema]:
        verify_station_access(user, station_id, db)
        q = db.query(FuelTank).filter(FuelTank.station_id == station_id)
        if status and status != "ALL":
            q = q.filter(FuelTank.status == status)
        if fuel_type_id and fuel_type_id != "ALL":
            q = q.filter(FuelTank.fuel_type_id == fuel_type_id)
        rows = q.order_by(FuelTank.tank_number.asc()).all()
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.tank_number.lower() or s in r.name.lower()]
        ft_map = {ft.id: ft for ft in db.query(FuelType).all()}
        return [StationAssetsService._to_tank(t, ft_map[t.fuel_type_id]) for t in rows if t.fuel_type_id in ft_map]

    @staticmethod
    def create_tank(
        db: Session, user: AuthenticatedContext, station_id: str, data: TankFormData
    ) -> FuelTankSchema:
        verify_station_access(user, station_id, db)
        st = db.query(Station).filter(Station.id == station_id).first()
        ft = db.query(FuelType).filter(FuelType.id == data.fuelTypeId).first()
        if not st or not ft:
            raise BusinessValidationError("Invalid station or fuel type.")
        num = data.tankNumber.strip().upper()
        if db.query(FuelTank).filter(FuelTank.station_id == station_id, FuelTank.tank_number == num).first():
            raise ConflictError(f"Tank '{num}' already exists on this station.", field="tankNumber")
        now = utc_now_iso()
        t = FuelTank(
            id=f"tnk-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id,
            station_id=station_id,
            tank_number=num,
            name=data.name.strip(),
            capacity=data.capacity,
            fuel_type_id=ft.id,
            operating_status=data.operatingStatus,
            status=data.status,
            created_at=now,
            updated_at=now,
        )
        db.add(t)
        db.commit()
        db.refresh(t)
        return StationAssetsService._to_tank(t, ft)

    @staticmethod
    def update_tank(
        db: Session, user: AuthenticatedContext, station_id: str, tank_id: str, data: TankFormData
    ) -> FuelTankSchema:
        verify_station_access(user, station_id, db)
        t = db.query(FuelTank).filter(FuelTank.id == tank_id, FuelTank.station_id == station_id).first()
        if not t:
            raise NotFoundError("Tank not found.")
        ft = db.query(FuelType).filter(FuelType.id == data.fuelTypeId).first()
        if not ft:
            raise BusinessValidationError("Invalid fuelTypeId.", field="fuelTypeId")
        num = data.tankNumber.strip().upper()
        if (
            db.query(FuelTank)
            .filter(FuelTank.station_id == station_id, FuelTank.tank_number == num, FuelTank.id != tank_id)
            .first()
        ):
            raise ConflictError(f"Tank '{num}' already exists.", field="tankNumber")
        t.tank_number = num
        t.name = data.name.strip()
        t.capacity = data.capacity
        t.fuel_type_id = ft.id
        t.operating_status = data.operatingStatus
        t.status = data.status
        t.updated_at = utc_now_iso()
        db.commit()
        db.refresh(t)
        return StationAssetsService._to_tank(t, ft)

    @staticmethod
    def update_tank_status(
        db: Session, user: AuthenticatedContext, station_id: str, tank_id: str, status: str
    ) -> FuelTankSchema:
        verify_station_access(user, station_id, db)
        t = db.query(FuelTank).filter(FuelTank.id == tank_id, FuelTank.station_id == station_id).first()
        if not t:
            raise NotFoundError("Tank not found.")
        ft = db.query(FuelType).filter(FuelType.id == t.fuel_type_id).first()
        t.status = status
        t.operating_status = "Closed" if status == "Inactive" else "Open"
        t.updated_at = utc_now_iso()
        db.commit()
        db.refresh(t)
        return StationAssetsService._to_tank(t, ft)  # type: ignore[arg-type]

    @staticmethod
    def get_tank_summary(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> TankSummaryMetrics:
        tanks = StationAssetsService.list_tanks(db, user, station_id)
        return TankSummaryMetrics(
            totalTanks=len(tanks),
            activeTanks=sum(1 for t in tanks if t.status == "Active"),
            inactiveTanks=sum(1 for t in tanks if t.status == "Inactive"),
            totalCapacity=sum(t.capacity for t in tanks),
            fuelTypesConfiguredCount=len({t.fuelType.id for t in tanks}),
        )

    # ------------------------------------------------------------------
    # SUPPLIERS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_supplier(s: FuelSupplier) -> FuelSupplierSchema:
        return FuelSupplierSchema(
            id=s.id,
            dealerId=s.organization_id,
            name=s.name,
            code=s.code,
            contactPerson=s.contact_person,
            phone=s.phone,
            email=s.email,
            address=s.address,
            city=s.city,
            state=s.state,
            postalCode=s.postal_code,
            status=s.status,  # type: ignore[arg-type]
            createdAt=s.created_at,
            updatedAt=s.updated_at,
        )

    @staticmethod
    def list_suppliers(
        db: Session,
        user: AuthenticatedContext,
        status: Optional[str] = None,
        city: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[FuelSupplierSchema]:
        q = db.query(FuelSupplier)
        if user.plane != "CONTROL":
            q = q.filter(FuelSupplier.organization_id == user.organization_id)
        if status and status != "ALL":
            q = q.filter(FuelSupplier.status == status)
        if city and city != "ALL":
            q = q.filter(FuelSupplier.city == city)
        rows = q.order_by(FuelSupplier.name.asc()).all()
        if search:
            s = search.lower()
            rows = [
                r
                for r in rows
                if s in r.name.lower() or s in r.code.lower() or s in r.contact_person.lower()
            ]
        return [StationAssetsService._to_supplier(r) for r in rows]

    @staticmethod
    def create_supplier(
        db: Session, user: AuthenticatedContext, data: SupplierFormData
    ) -> FuelSupplierSchema:
        org_id = user.organization_id or "dealer-01"
        code = data.code.strip().upper()
        if (
            db.query(FuelSupplier)
            .filter(FuelSupplier.organization_id == org_id, FuelSupplier.code == code)
            .first()
        ):
            raise ConflictError(f"Supplier code '{code}' already exists.", field="code")
        now = utc_now_iso()
        s = FuelSupplier(
            id=f"sup-{uuid.uuid4().hex[:8]}",
            organization_id=org_id,
            name=data.name.strip(),
            code=code,
            contact_person=data.contactPerson.strip(),
            phone=data.phone.strip(),
            email=data.email,
            address=data.address.strip(),
            city=data.city.strip(),
            state=data.state.strip(),
            postal_code=data.postalCode.strip(),
            status=data.status or "Active",
            created_at=now,
            updated_at=now,
        )
        db.add(s)
        db.commit()
        db.refresh(s)
        return StationAssetsService._to_supplier(s)

    @staticmethod
    def update_supplier(
        db: Session, user: AuthenticatedContext, supplier_id: str, data: SupplierFormData
    ) -> FuelSupplierSchema:
        q = db.query(FuelSupplier).filter(FuelSupplier.id == supplier_id)
        if user.plane != "CONTROL":
            q = q.filter(FuelSupplier.organization_id == user.organization_id)
        s = q.first()
        if not s:
            raise NotFoundError("Supplier not found.")
        code = data.code.strip().upper()
        if (
            db.query(FuelSupplier)
            .filter(
                FuelSupplier.organization_id == s.organization_id,
                FuelSupplier.code == code,
                FuelSupplier.id != supplier_id,
            )
            .first()
        ):
            raise ConflictError(f"Supplier code '{code}' already exists.", field="code")
        s.name = data.name.strip()
        s.code = code
        s.contact_person = data.contactPerson.strip()
        s.phone = data.phone.strip()
        s.email = data.email
        s.address = data.address.strip()
        s.city = data.city.strip()
        s.state = data.state.strip()
        s.postal_code = data.postalCode.strip()
        if data.status:
            s.status = data.status
        s.updated_at = utc_now_iso()
        db.commit()
        db.refresh(s)
        return StationAssetsService._to_supplier(s)

    @staticmethod
    def update_supplier_status(
        db: Session, user: AuthenticatedContext, supplier_id: str, status: str
    ) -> FuelSupplierSchema:
        q = db.query(FuelSupplier).filter(FuelSupplier.id == supplier_id)
        if user.plane != "CONTROL":
            q = q.filter(FuelSupplier.organization_id == user.organization_id)
        s = q.first()
        if not s:
            raise NotFoundError("Supplier not found.")
        s.status = status
        s.updated_at = utc_now_iso()
        db.commit()
        db.refresh(s)
        return StationAssetsService._to_supplier(s)

    @staticmethod
    def get_supplier_summary(db: Session, user: AuthenticatedContext) -> dict:
        suppliers = StationAssetsService.list_suppliers(db, user)
        cities = sorted({s.city for s in suppliers})
        return {
            "metrics": SupplierSummaryMetrics(
                totalSuppliers=len(suppliers),
                activeSuppliers=sum(1 for s in suppliers if s.status == "Active"),
                inactiveSuppliers=sum(1 for s in suppliers if s.status == "Inactive"),
                locationsCoveredCount=len(cities),
            ),
            "cities": cities,
        }

    # ------------------------------------------------------------------
    # MANAGED USERS (TENANT-SCOPED)
    # ------------------------------------------------------------------
    @staticmethod
    def _to_managed_user(db: Session, u: UserProfile) -> ManagedUser:
        assigns = (
            db.query(UserStationAssignment.station_id)
            .filter(UserStationAssignment.user_id == u.id)
            .all()
        )
        sids = [a[0] for a in assigns]
        st_map = {s.id: s.name for s in db.query(Station).all()}
        return ManagedUser(
            id=u.id,
            dealerId=u.organization_id or "dealer-01",
            name=u.full_name,
            fullName=u.full_name,
            email=u.email,
            phone=u.phone or "",
            role=u.role,  # type: ignore[arg-type]
            status="Active" if u.status == "Active" else "Inactive",
            stationIds=sids,
            stationNames=[st_map.get(sid, sid) for sid in sids],
            createdAt=u.created_at,
            updatedAt=u.updated_at,
            lastActiveAt=u.last_active_at,
            avatarUrl=u.avatar_url,
        )

    @staticmethod
    def list_users(
        db: Session,
        user: AuthenticatedContext,
        role: Optional[str] = None,
        status: Optional[str] = None,
        station_id: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[ManagedUser]:
        q = db.query(UserProfile).filter(UserProfile.plane == "WEB")
        if user.plane != "CONTROL":
            q = q.filter(UserProfile.organization_id == user.organization_id)
        if role and role != "ALL":
            q = q.filter(UserProfile.role == role)
        if status and status != "ALL":
            q = q.filter(UserProfile.status == status)
        rows = q.order_by(UserProfile.full_name.asc()).all()
        items = [StationAssetsService._to_managed_user(db, r) for r in rows]

        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            items = [
                u
                for u in items
                if station_id in u.stationIds or u.role == "DEALER_OWNER"
            ]
        elif user.role == "STATION_MANAGER":
            allowed = set(user.assigned_stations)
            items = [u for u in items if any(sid in allowed for sid in u.stationIds)]

        if search:
            s = search.lower()
            items = [u for u in items if s in u.name.lower() or s in u.email.lower() or s in u.phone.lower()]
        return items

    @staticmethod
    def _validate_user_form(data: UserFormData) -> None:
        if not data.name.strip():
            raise BusinessValidationError("Name is required.", field="name")
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", data.email.strip()):
            raise BusinessValidationError("Invalid email address.", field="email")
        if len(data.phone.strip()) < 7:
            raise BusinessValidationError("Phone number must be at least 7 characters.", field="phone")
        if data.role in ("STATION_MANAGER", "PUMP_OPERATOR") and not data.stationIds:
            raise BusinessValidationError(
                "At least one station assignment is required.", field="stationIds"
            )

    @staticmethod
    def create_user(
        db: Session, user: AuthenticatedContext, data: UserFormData
    ) -> ManagedUser:
        StationAssetsService._validate_user_form(data)
        org_id = user.organization_id or "dealer-01"
        email = data.email.strip().lower()
        if db.query(UserProfile).filter(UserProfile.email == email).first():
            raise ConflictError(f"Email '{email}' is already registered.", field="email")
        # Verify stations belong to org
        for sid in data.stationIds:
            st = db.query(Station).filter(Station.id == sid, Station.organization_id == org_id).first()
            if not st:
                raise BusinessValidationError(f"Station '{sid}' not found in your organization.", field="stationIds")

        now = utc_now_iso()
        u = UserProfile(
            id=f"usr-{uuid.uuid4().hex[:8]}",
            organization_id=org_id,
            full_name=data.name.strip(),
            email=email,
            phone=data.phone.strip(),
            password_hash=hash_password(data.password or "password123"),
            role=data.role,
            plane="WEB",
            status=data.status,
            created_at=now,
            updated_at=now,
        )
        db.add(u)
        db.flush()
        for idx, sid in enumerate(dict.fromkeys(data.stationIds)):
            db.add(
                UserStationAssignment(
                    user_id=u.id, station_id=sid, is_primary=(idx == 0), assigned_at=now
                )
            )
        db.commit()
        db.refresh(u)
        return StationAssetsService._to_managed_user(db, u)

    @staticmethod
    def update_user(
        db: Session, user: AuthenticatedContext, user_id: str, data: UserFormData
    ) -> ManagedUser:
        StationAssetsService._validate_user_form(data)
        q = db.query(UserProfile).filter(UserProfile.id == user_id)
        if user.plane != "CONTROL":
            q = q.filter(UserProfile.organization_id == user.organization_id)
        u = q.first()
        if not u:
            raise NotFoundError("User not found.")
        email = data.email.strip().lower()
        if db.query(UserProfile).filter(UserProfile.email == email, UserProfile.id != user_id).first():
            raise ConflictError(f"Email '{email}' is already registered.", field="email")

        org_id = u.organization_id
        for sid in data.stationIds:
            st = db.query(Station).filter(Station.id == sid, Station.organization_id == org_id).first()
            if not st:
                raise BusinessValidationError(f"Station '{sid}' not found in organization.", field="stationIds")

        now = utc_now_iso()
        u.full_name = data.name.strip()
        u.email = email
        u.phone = data.phone.strip()
        u.role = data.role
        u.status = data.status
        u.updated_at = now
        db.query(UserStationAssignment).filter(UserStationAssignment.user_id == u.id).delete()
        for idx, sid in enumerate(dict.fromkeys(data.stationIds)):
            db.add(
                UserStationAssignment(
                    user_id=u.id, station_id=sid, is_primary=(idx == 0), assigned_at=now
                )
            )
        db.commit()
        db.refresh(u)
        return StationAssetsService._to_managed_user(db, u)

    @staticmethod
    def update_user_status(
        db: Session, user: AuthenticatedContext, user_id: str, status: str
    ) -> ManagedUser:
        q = db.query(UserProfile).filter(UserProfile.id == user_id)
        if user.plane != "CONTROL":
            q = q.filter(UserProfile.organization_id == user.organization_id)
        u = q.first()
        if not u:
            raise NotFoundError("User not found.")
        u.status = status
        u.updated_at = utc_now_iso()
        db.commit()
        db.refresh(u)
        return StationAssetsService._to_managed_user(db, u)

    @staticmethod
    def get_user_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> UserSummaryMetrics:
        users = StationAssetsService.list_users(db, user, station_id=station_id)
        return UserSummaryMetrics(
            totalUsers=len(users),
            activeUsers=sum(1 for u in users if u.status == "Active"),
            stationManagers=sum(1 for u in users if u.role == "STATION_MANAGER"),
            pumpAttendants=sum(1 for u in users if u.role == "PUMP_OPERATOR"),
        )
