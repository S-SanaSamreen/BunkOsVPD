from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.assets import FuelDispenser, FuelNozzle, FuelSupplier, FuelTank, FuelType
from app.models.core import (
    Organization,
    OrganizationSubscription,
    PlatformAuditLog,
    PlatformFeature,
    Station,
    SubscriptionPlan,
    SupportIssue,
    UserProfile,
    UserStationAssignment,
    Zone,
)
from app.models.governance import (
    AttendantVerificationModel,
    AuditLogModel,
    ComplianceDocumentModel,
    CreditCustomerModel,
    CreditTransactionModel,
    MaintenanceRecordModel,
    ReconciliationRecordModel,
    SystemNotificationModel,
    UserSettingsModel,
)
from app.models.operations import (
    DipReadingModel,
    FuelDispensingRecordModel,
    FuelInventoryModel,
    FuelPriceModel,
    FuelPriceRevisionModel,
    FuelReceiptModel,
    InventoryAdjustmentModel,
    InventoryMovementModel,
    LubricantProductModel,
    LubricantSaleEntryModel,
    MeterReadingModel,
    PaymentReconciliationModel,
    SaleRecordModel,
    ShiftModel,
)


def seed_database_if_empty(db: Session) -> None:
    """
    Non-destructive baseline bootstrap for empty development/test databases.
    Never overwrites or truncates existing records.
    """
    if db.query(Organization).count() > 0:
        return

    now = "2026-12-01T08:00:00Z"
    default_pw_hash = hash_password("password123")

    # 1. Fuel Types
    fuel_types = [
        FuelType(id="ft-ms", name="Motor Spirit (Petrol)", code="MS", badge_variant="petrol"),
        FuelType(id="ft-hsd", name="High Speed Diesel", code="HSD", badge_variant="diesel"),
        FuelType(id="ft-xp95", name="XP95 Premium Petrol", code="XP95", badge_variant="premium"),
        FuelType(id="ft-cng", name="Compressed Natural Gas", code="CNG", badge_variant="cng"),
    ]
    db.add_all(fuel_types)
    db.flush()

    # 2. Organizations
    orgs = [
        Organization(
            id="dealer-01",
            name="Highway Fuels India Pvt. Ltd.",
            legal_name="Highway Fuels India Private Limited",
            contact_person="Vikramaditya Rao",
            email="dealer@highwayfuels.com",
            phone="+91 98765 43210",
            status="Active",
            subscription_plan="Enterprise",
            subscription_status="Active",
            subscription_renewal_date="2027-01-15T00:00:00Z",
            address="Plot 14, Jubilee Hills",
            city="Hyderabad",
            state="Telangana",
            country="India",
            timezone="Asia/Kolkata",
            enabled_features=[
                "shift_reconciliation",
                "dip_readings",
                "lubricants_pos",
                "fleet_khata",
                "daily_work_reports",
            ],
            created_at="2026-01-15T08:00:00Z",
            last_activity_at=now,
        ),
        Organization(
            id="dealer-02",
            name="Deccan Petro Retailers",
            legal_name="Deccan Petro Retailers LLP",
            contact_person="Srinivas Reddy",
            email="ops@deccanpetro.com",
            phone="+91 90000 11223",
            status="Trial",
            subscription_plan="Growth",
            subscription_status="Trial",
            subscription_renewal_date="2026-12-30T00:00:00Z",
            address="12 Banjara Hills",
            city="Hyderabad",
            state="Telangana",
            country="India",
            timezone="Asia/Kolkata",
            enabled_features=["shift_reconciliation", "dip_readings"],
            created_at="2026-10-01T08:00:00Z",
            last_activity_at=now,
        ),
    ]
    db.add_all(orgs)
    db.flush()

    # 3. Zones
    zones = [
        Zone(
            id="zone-south-01",
            organization_id="dealer-01",
            name="South Zone - Telangana & Karnataka",
            code="SOUTH-01",
            state="Telangana",
            region="South India",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        Zone(
            id="zone-west-01",
            organization_id="dealer-01",
            name="West Zone - Maharashtra & Goa",
            code="WEST-01",
            state="Maharashtra",
            region="West India",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
    ]
    db.add_all(zones)
    db.flush()

    # 4. Stations
    stations = [
        Station(
            id="stn-01",
            organization_id="dealer-01",
            zone_id="zone-south-01",
            name="Highway Super Fuels",
            code="STN-HYD-04",
            status="Active",
            operating_status="Open",
            address="Plot 14, NH 44, Medchal Highway",
            city="Hyderabad",
            state="Telangana",
            postal_code="500072",
            phone="+91 98490 12345",
            email="manager.hyd04@highwayfuels.com",
            timezone="Asia/Kolkata",
            created_at="2024-03-15T08:30:00Z",
            updated_at=now,
        ),
        Station(
            id="stn-02",
            organization_id="dealer-01",
            zone_id="zone-south-01",
            name="City Center Auto Care",
            code="STN-BLR-09",
            status="Active",
            operating_status="Open",
            address="42 MG Road, Ashok Nagar",
            city="Bengaluru",
            state="Karnataka",
            postal_code="560001",
            phone="+91 98801 54321",
            email="blr09.ops@highwayfuels.com",
            timezone="Asia/Kolkata",
            created_at="2024-06-10T10:00:00Z",
            updated_at=now,
        ),
        Station(
            id="stn-03",
            organization_id="dealer-01",
            zone_id="zone-west-01",
            name="Expressway Fuel Hub",
            code="STN-PUN-02",
            status="Active",
            operating_status="Open",
            address="Sector 29, Mumbai-Pune Bypass Road",
            city="Pune",
            state="Maharashtra",
            postal_code="411038",
            phone="+91 97654 87654",
            email="pune02.bunk@highwayfuels.com",
            timezone="Asia/Kolkata",
            created_at="2024-09-01T11:45:00Z",
            updated_at=now,
        ),
        Station(
            id="stn-04",
            organization_id="dealer-01",
            zone_id="zone-south-01",
            name="Metro Junction Bunk",
            code="STN-MAA-11",
            status="Active",
            operating_status="Open",
            address="Survey 112, OMR Perungudi",
            city="Chennai",
            state="Tamil Nadu",
            postal_code="600096",
            phone="+91 94440 98765",
            email="omr.chennai@highwayfuels.com",
            timezone="Asia/Kolkata",
            created_at="2025-01-20T09:00:00Z",
            updated_at=now,
        ),
        Station(
            id="stn-deccan-01",
            organization_id="dealer-02",
            zone_id=None,
            name="Deccan Highway Fuel Point",
            code="STN-DEC-01",
            status="Active",
            operating_status="Open",
            address="NH 65, Sangareddy",
            city="Hyderabad",
            state="Telangana",
            postal_code="502001",
            phone="+91 90000 44556",
            email="ops@deccanpetro.com",
            timezone="Asia/Kolkata",
            created_at="2026-10-05T09:00:00Z",
            updated_at=now,
        ),
    ]
    db.add_all(stations)
    db.flush()

    # 5. Users (all 6 roles + multi-tenant demo users)
    users = [
        UserProfile(
            id="usr-admin-01",
            organization_id=None,
            full_name="Aditi Sharma",
            email="admin@bunkos.com",
            phone="+91 99999 88888",
            password_hash=default_pw_hash,
            role="SUPER_ADMIN",
            plane="CONTROL",
            status="Active",
            created_at="2026-01-01T00:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-support-01",
            organization_id=None,
            full_name="Karan Mehta",
            email="support@bunkos.com",
            phone="+91 99999 77777",
            password_hash=default_pw_hash,
            role="SUPPORT_AGENT",
            plane="CONTROL",
            status="Active",
            created_at="2026-01-05T00:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-auditor-01",
            organization_id=None,
            full_name="Neha Iyer",
            email="auditor@bunkos.com",
            phone="+91 99999 66666",
            password_hash=default_pw_hash,
            role="COMPLIANCE_AUDITOR",
            plane="CONTROL",
            status="Active",
            created_at="2026-01-10T00:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-dealer-01",
            organization_id="dealer-01",
            full_name="Vikramaditya Rao",
            email="dealer@highwayfuels.com",
            phone="+91 98765 43210",
            password_hash=default_pw_hash,
            role="DEALER_OWNER",
            plane="WEB",
            status="Active",
            created_at="2026-01-15T08:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-mgr-01",
            organization_id="dealer-01",
            full_name="Rajesh Kumar",
            email="manager@highwayfuels.com",
            phone="+91 98480 12345",
            password_hash=default_pw_hash,
            role="STATION_MANAGER",
            plane="WEB",
            status="Active",
            created_at="2026-02-01T09:30:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-mgr-02",
            organization_id="dealer-01",
            full_name="Ananya Deshmukh",
            email="ananya.d@highwayfuels.com",
            phone="+91 98230 45678",
            password_hash=default_pw_hash,
            role="STATION_MANAGER",
            plane="WEB",
            status="Active",
            created_at="2026-02-15T10:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-op-01",
            organization_id="dealer-01",
            full_name="Ramesh Kannan",
            email="attendant@highwayfuels.com",
            phone="+91 91234 56789",
            password_hash=default_pw_hash,
            role="PUMP_OPERATOR",
            plane="WEB",
            status="Active",
            created_at="2026-02-10T06:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-op-02",
            organization_id="dealer-01",
            full_name="Suresh Verma",
            email="suresh.v@highwayfuels.com",
            phone="+91 98711 22334",
            password_hash=default_pw_hash,
            role="PUMP_OPERATOR",
            plane="WEB",
            status="Active",
            created_at="2026-02-12T06:30:00Z",
            updated_at=now,
            last_active_at=now,
        ),
        UserProfile(
            id="usr-dealer-02",
            organization_id="dealer-02",
            full_name="Srinivas Reddy",
            email="ops@deccanpetro.com",
            phone="+91 90000 11223",
            password_hash=default_pw_hash,
            role="DEALER_OWNER",
            plane="WEB",
            status="Active",
            created_at="2026-10-01T08:00:00Z",
            updated_at=now,
            last_active_at=now,
        ),
    ]
    db.add_all(users)
    db.flush()

    assignments = [
        UserStationAssignment(user_id="usr-mgr-01", station_id="stn-01", is_primary=True, assigned_at=now),
        UserStationAssignment(user_id="usr-mgr-02", station_id="stn-02", is_primary=True, assigned_at=now),
        UserStationAssignment(user_id="usr-mgr-02", station_id="stn-03", is_primary=False, assigned_at=now),
        UserStationAssignment(user_id="usr-op-01", station_id="stn-01", is_primary=True, assigned_at=now),
        UserStationAssignment(user_id="usr-op-02", station_id="stn-01", is_primary=True, assigned_at=now),
    ]
    db.add_all(assignments)

    # 6. Subscription Plans, Subscriptions, Features, Support, Platform Audit Logs
    plans = [
        SubscriptionPlan(
            id="plan-starter",
            name="Starter",
            code="starter",
            description="Single-station forecourt essentials",
            price_per_month=2499.0,
            billing_interval="MONTHLY",
            max_stations=2,
            max_users=15,
            status="Active",
            features=["shift_reconciliation", "dip_readings"],
        ),
        SubscriptionPlan(
            id="plan-growth",
            name="Growth",
            code="growth",
            description="Multi-station operations & credit management",
            price_per_month=6999.0,
            billing_interval="MONTHLY",
            max_stations=10,
            max_users=75,
            status="Active",
            features=["shift_reconciliation", "dip_readings", "lubricants_pos", "fleet_khata"],
        ),
        SubscriptionPlan(
            id="plan-enterprise",
            name="Enterprise",
            code="enterprise",
            description="Unlimited network governance, audit & reporting",
            price_per_month=14999.0,
            billing_interval="ANNUAL",
            max_stations=100,
            max_users=1000,
            status="Active",
            features=[
                "shift_reconciliation",
                "dip_readings",
                "lubricants_pos",
                "fleet_khata",
                "daily_work_reports",
            ],
        ),
    ]
    db.add_all(plans)
    db.flush()

    db.add_all([
        OrganizationSubscription(
            id="sub-01",
            organization_id="dealer-01",
            plan_id="plan-enterprise",
            status="Active",
            amount=14999.0,
            billing_interval="ANNUAL",
            start_date="2026-01-15T00:00:00Z",
            renewal_date="2027-01-15T00:00:00Z",
            auto_renew=True,
        ),
        OrganizationSubscription(
            id="sub-02",
            organization_id="dealer-02",
            plan_id="plan-growth",
            status="Trial",
            amount=6999.0,
            billing_interval="MONTHLY",
            start_date="2026-10-01T00:00:00Z",
            renewal_date="2026-12-30T00:00:00Z",
            auto_renew=False,
        ),
    ])

    db.add_all([
        PlatformFeature(
            id="feat-01",
            key="shift_reconciliation",
            name="Shift Reconciliation Matrix",
            category="Operations",
            description="Cross-verify nozzle meter sales against shift payments.",
            global_status="ENABLED",
            tier_requirement="Starter",
            updated_at=now,
        ),
        PlatformFeature(
            id="feat-02",
            key="daily_work_reports",
            name="Daily Work Reports & PDF Export",
            category="Reports",
            description="Flexible 1/3/7/15/monthly/custom PDF generation.",
            global_status="ENABLED",
            tier_requirement="Growth",
            updated_at=now,
        ),
        PlatformFeature(
            id="feat-03",
            key="fleet_khata",
            name="Fleet Khata Credit Ledger",
            category="Credit",
            description="Business credit customer limits, invoices & aging.",
            global_status="ENABLED",
            tier_requirement="Growth",
            updated_at=now,
        ),
    ])

    db.add(
        SupportIssue(
            id="sup-01",
            organization_id="dealer-01",
            station_id="stn-01",
            reported_by="Rajesh Kumar",
            reported_by_email="manager@highwayfuels.com",
            category="HARDWARE",
            priority="MEDIUM",
            status="OPEN",
            subject="ATG Probe Delay on Tank 2",
            description="Intermittent polling delay on Tank 2 diesel probe during night shift.",
            assigned_to="Karan Mehta",
            internal_notes=[],
            created_at=now,
            updated_at=now,
        )
    )

    db.add(
        PlatformAuditLog(
            id="pal-01",
            timestamp=now,
            actor="Aditi Sharma",
            actor_email="admin@bunkos.com",
            actor_role="SUPER_ADMIN",
            action="ORGANIZATION_PROVISIONED",
            organization_id="dealer-01",
            resource="Organization",
            resource_id="dealer-01",
            result="SUCCESS",
            ip_address="127.0.0.1",
            details="Provisioned Highway Fuels India Pvt. Ltd. Enterprise tenant.",
        )
    )

    # 7. Forecourt Assets (Dispensers, Nozzles, Tanks, Suppliers)
    db.add_all([
        FuelDispenser(
            id="dsp-01-01",
            organization_id="dealer-01",
            station_id="stn-01",
            dispenser_number="MPD-01",
            name="Island 1 Multi-Product Dispenser",
            make_model="Gilbarco Encore 700S",
            operating_status="Open",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        FuelDispenser(
            id="dsp-01-02",
            organization_id="dealer-01",
            station_id="stn-01",
            dispenser_number="MPD-02",
            name="Island 2 High-Flow Diesel Bay",
            make_model="Tokheim Quantium 510",
            operating_status="Open",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
    ])
    db.flush()

    db.add_all([
        FuelNozzle(
            id="nz-01-01-01",
            organization_id="dealer-01",
            station_id="stn-01",
            dispenser_id="dsp-01-01",
            nozzle_number="N1",
            fuel_type_id="ft-ms",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        FuelNozzle(
            id="nz-01-01-02",
            organization_id="dealer-01",
            station_id="stn-01",
            dispenser_id="dsp-01-01",
            nozzle_number="N2",
            fuel_type_id="ft-hsd",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        FuelNozzle(
            id="nz-01-01-03",
            organization_id="dealer-01",
            station_id="stn-01",
            dispenser_id="dsp-01-01",
            nozzle_number="N3",
            fuel_type_id="ft-xp95",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        FuelNozzle(
            id="nz-01-02-01",
            organization_id="dealer-01",
            station_id="stn-01",
            dispenser_id="dsp-01-02",
            nozzle_number="N4",
            fuel_type_id="ft-hsd",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
    ])

    db.add_all([
        FuelTank(
            id="tnk-01-01",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_number="T-01",
            name="Underground Petrol Tank 1",
            capacity=20000,
            fuel_type_id="ft-ms",
            operating_status="Open",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        FuelTank(
            id="tnk-01-02",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_number="T-02",
            name="Underground Diesel Tank 1",
            capacity=40000,
            fuel_type_id="ft-hsd",
            operating_status="Open",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
        FuelTank(
            id="tnk-01-03",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_number="T-03",
            name="XP95 Premium Tank",
            capacity=15000,
            fuel_type_id="ft-xp95",
            operating_status="Open",
            status="Active",
            created_at=now,
            updated_at=now,
        ),
    ])

    db.add(
        FuelSupplier(
            id="sup-ioc-01",
            organization_id="dealer-01",
            name="IndianOil Cherlapally Terminal",
            code="IOCL-HYD-01",
            contact_person="Raghavendra Rao",
            phone="+91 98490 55443",
            email="dispatch.hyd@iocl-demo.in",
            address="Cherlapally POL Terminal",
            city="Hyderabad",
            state="Telangana",
            postal_code="500051",
            status="Active",
            created_at=now,
            updated_at=now,
        )
    )
    db.flush()

    ms_ref = {"id": "ft-ms", "name": "Motor Spirit (Petrol)", "code": "MS", "badgeVariant": "petrol"}
    hsd_ref = {"id": "ft-hsd", "name": "High Speed Diesel", "code": "HSD", "badgeVariant": "diesel"}
    xp_ref = {"id": "ft-xp95", "name": "XP95 Premium Petrol", "code": "XP95", "badgeVariant": "premium"}

    # 8. Fuel Prices, Shifts, Meter Readings, Fuel Dispensing, Sales & Reconciliations
    db.add_all([
        FuelPriceModel(
            id="fp-stn-01-ft-ms",
            organization_id="dealer-01",
            station_id="stn-01",
            fuel_type=ms_ref,
            unit="Litres",
            current_price=107.41,
            previous_price=107.10,
            price_change=0.31,
            effective_from=now,
            updated_by="usr-mgr-01",
            updated_by_name="Rajesh Kumar",
            reference_note="Daily OMC RSP update",
            updated_at=now,
        ),
        FuelPriceModel(
            id="fp-stn-01-ft-hsd",
            organization_id="dealer-01",
            station_id="stn-01",
            fuel_type=hsd_ref,
            unit="Litres",
            current_price=95.65,
            previous_price=95.65,
            price_change=0.0,
            effective_from=now,
            updated_by="usr-mgr-01",
            updated_by_name="Rajesh Kumar",
            updated_at=now,
        ),
        FuelPriceModel(
            id="fp-stn-01-ft-xp95",
            organization_id="dealer-01",
            station_id="stn-01",
            fuel_type=xp_ref,
            unit="Litres",
            current_price=114.20,
            previous_price=113.80,
            price_change=0.40,
            effective_from=now,
            updated_by="usr-mgr-01",
            updated_by_name="Rajesh Kumar",
            updated_at=now,
        ),
    ])
    db.add(
        FuelPriceRevisionModel(
            id="rev-01",
            organization_id="dealer-01",
            station_id="stn-01",
            fuel_type=ms_ref,
            unit="Litres",
            old_price=107.10,
            new_price=107.41,
            change_amount=0.31,
            change_percent=0.29,
            effective_from=now,
            updated_by="usr-mgr-01",
            updated_by_name="Rajesh Kumar",
            reason="Daily OMC RSP update",
            created_at=now,
        )
    )

    db.add_all([
        ShiftModel(
            id="sh-01",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_code="SH-20261202-M1",
            name="Morning Forecourt Shift",
            shift_date="2026-12-02",
            start_time="06:00",
            end_time="14:00",
            status="Open",
            manager_id="usr-mgr-01",
            attendant_ids=["usr-op-01", "usr-op-02"],
            notes="Active morning forecourt shift.",
            created_at=now,
            updated_at=now,
            started_at="2026-12-02T06:00:00Z",
        ),
        ShiftModel(
            id="sh-02",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_code="SH-20261201-E1",
            name="Evening Forecourt Shift",
            shift_date="2026-12-01",
            start_time="14:00",
            end_time="22:00",
            status="Submitted",
            manager_id="usr-mgr-01",
            attendant_ids=["usr-op-01"],
            notes="Awaiting manager verification.",
            created_at=now,
            updated_at=now,
            started_at="2026-12-01T14:00:00Z",
            submitted_at="2026-12-01T22:05:00Z",
        ),
    ])
    db.flush()

    db.add_all([
        MeterReadingModel(
            id="mr-01-open",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-01",
            dispenser_id="dsp-01-01",
            nozzle_id="nz-01-01-01",
            reading_type="OPENING",
            reading_value=125400.0,
            recorded_at="2026-12-02T06:05:00Z",
            recorded_by="usr-op-01",
            status="Verified",
            verified_by="usr-mgr-01",
            verified_at="2026-12-02T06:10:00Z",
            created_at=now,
            updated_at=now,
        ),
        MeterReadingModel(
            id="mr-02-open",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            dispenser_id="dsp-01-01",
            nozzle_id="nz-01-01-01",
            reading_type="OPENING",
            reading_value=124900.0,
            recorded_at="2026-12-01T14:05:00Z",
            recorded_by="usr-op-01",
            status="Verified",
            verified_by="usr-mgr-01",
            verified_at="2026-12-01T14:10:00Z",
            created_at=now,
            updated_at=now,
        ),
        MeterReadingModel(
            id="mr-02-close",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            dispenser_id="dsp-01-01",
            nozzle_id="nz-01-01-01",
            reading_type="CLOSING",
            reading_value=125400.0,
            recorded_at="2026-12-01T22:02:00Z",
            recorded_by="usr-op-01",
            status="Submitted",
            created_at=now,
            updated_at=now,
        ),
    ])
    db.flush()

    db.add(
        FuelDispensingRecordModel(
            id="fdr-02-01",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            dispenser_id="dsp-01-01",
            nozzle_id="nz-01-01-01",
            fuel_type=ms_ref,
            opening_meter_reading_id="mr-02-open",
            closing_meter_reading_id="mr-02-close",
            opening_reading_value=124900.0,
            closing_reading_value=125400.0,
            dispensed_quantity=500.0,
            unit="Litres",
            rate_per_unit=107.41,
            gross_amount=53705.0,
            recorded_by="usr-op-01",
            recorded_at="2026-12-01T22:03:00Z",
            status="Submitted",
            created_at=now,
            updated_at=now,
        )
    )
    db.flush()

    db.add(
        SaleRecordModel(
            id="sale-02-01",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            fuel_type=ms_ref,
            dispenser_id="dsp-01-01",
            nozzle_id="nz-01-01-01",
            fuel_dispensing_record_id="fdr-02-01",
            quantity=500.0,
            unit="Litres",
            rate_per_unit=107.41,
            amount=53705.0,
            payment_method="UPI",
            recorded_by="usr-op-01",
            recorded_at="2026-12-01T22:04:00Z",
            status="Submitted",
            created_at=now,
            updated_at=now,
        )
    )

    db.add(
        PaymentReconciliationModel(
            id="pr-02",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            expected_amount=53705.0,
            recorded_amount=53705.0,
            variance=0.0,
            payment_breakdown=[
                {"method": "CASH", "amount": 20000.0},
                {"method": "UPI", "amount": 25705.0},
                {"method": "CARD", "amount": 8000.0},
            ],
            sales_record_ids=["sale-02-01"],
            status="Submitted",
            recorded_by="usr-op-01",
            notes="Evening handover slips attached.",
            created_at=now,
            updated_at=now,
        )
    )

    # 9. Inventory, Movements, Receipts, Dip Readings
    db.add_all([
        FuelInventoryModel(
            id="inv-01-01",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_id="tnk-01-01",
            fuel_type=ms_ref,
            opening_stock=14500.0,
            fuel_received=0.0,
            fuel_dispensed=500.0,
            adjustments=0.0,
            closing_stock=14000.0,
            tank_capacity=20000.0,
            available_capacity=6000.0,
            stock_level_percentage=70.0,
            stock_status="Normal",
            last_updated_at=now,
            created_at=now,
            updated_at=now,
        ),
        FuelInventoryModel(
            id="inv-01-02",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_id="tnk-01-02",
            fuel_type=hsd_ref,
            opening_stock=9500.0,
            fuel_received=0.0,
            fuel_dispensed=1200.0,
            adjustments=0.0,
            closing_stock=8300.0,
            tank_capacity=40000.0,
            available_capacity=31700.0,
            stock_level_percentage=20.75,
            stock_status="Low",
            last_updated_at=now,
            created_at=now,
            updated_at=now,
        ),
    ])

    db.add(
        InventoryMovementModel(
            id="mov-01",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_id="tnk-01-01",
            fuel_type=ms_ref,
            movement_type="DISPENSING",
            quantity=500.0,
            unit="Litres",
            reference_type="SHIFT",
            reference_id="sh-02",
            recorded_by="usr-op-01",
            recorded_at=now,
            status="Completed",
            created_at=now,
        )
    )

    db.add(
        InventoryAdjustmentModel(
            id="adj-01",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_id="tnk-01-01",
            fuel_type=ms_ref,
            adjustment_quantity=-12.0,
            reason="DENSITY_VARIATION",
            notes="Thermal shrinkage adjustment after morning dip",
            status="Pending",
            requested_by="usr-mgr-01",
            requested_at=now,
            created_at=now,
        )
    )

    db.add(
        FuelReceiptModel(
            id="rec-01",
            organization_id="dealer-01",
            station_id="stn-01",
            supplier_id="sup-ioc-01",
            supplier_name="IndianOil Cherlapally Terminal",
            supplier_code="IOCL-HYD-01",
            delivery_number="DN-2026-8841",
            tanker_number="TS09UB4421",
            driver_name="Narasimha Rao",
            delivery_date="2026-12-01",
            receiving_tank_id="tnk-01-01",
            fuel_type=ms_ref,
            expected_quantity=12000.0,
            received_quantity=11985.0,
            unit="Litres",
            variance=-15.0,
            status="Under Verification",
            received_by="usr-mgr-01",
            notes="Minor temperature variance within tolerance.",
            created_at=now,
            updated_at=now,
        )
    )

    db.add(
        DipReadingModel(
            id="dip-01",
            organization_id="dealer-01",
            station_id="stn-01",
            tank_id="tnk-01-01",
            tank_number="T-01",
            tank_name="Underground Petrol Tank 1",
            fuel_type=ms_ref,
            reading_date="2026-12-02",
            reading_type="OPENING",
            dip_level_cm=175.0,
            water_level_mm=0.0,
            temperature_c=27.5,
            density_observed=0.742,
            measured_volume_litres=14000.0,
            book_stock_litres=14000.0,
            variance_litres=0.0,
            variance_percent=0.0,
            variance_status="Normal",
            recorded_by="usr-mgr-01",
            recorded_by_name="Rajesh Kumar",
            recorded_at=now,
            created_at=now,
            updated_at=now,
        )
    )

    # 10. Lubricants
    db.add_all([
        LubricantProductModel(
            id="lub-4t-10w30",
            organization_id="dealer-01",
            name="2-Wheeler Engine Oil (4T) 10W-30",
            category="Engine Oils",
            sub_category="2-Wheeler Engine Oil (4T)",
            grade_or_variant="10W-30",
            vehicle_application="Bikes & Scooters",
            pack_options=[
                {
                    "id": "pack-900ml",
                    "label": "900ml Bottle",
                    "unitKind": "bottles",
                    "unitLabel": "Bottles",
                    "netQuantity": 900,
                    "netUnit": "ml",
                    "baseQuantity": 900,
                    "baseUnit": "ml",
                    "defaultRate": 380,
                }
            ],
            default_pack_id="pack-900ml",
            is_active=True,
            created_at=now,
            updated_at=now,
        ),
        LubricantProductModel(
            id="lub-def-10l",
            organization_id="dealer-01",
            name="AdBlue DEF Diesel Exhaust Fluid",
            category="Emission & Maintenance Fluids",
            sub_category="Diesel Exhaust Fluid",
            grade_or_variant="ISO 22241",
            vehicle_application="BS6 Commercial Trucks",
            pack_options=[
                {
                    "id": "pack-10l",
                    "label": "10L Can",
                    "unitKind": "cans",
                    "unitLabel": "Cans",
                    "netQuantity": 10,
                    "netUnit": "L",
                    "baseQuantity": 10000,
                    "baseUnit": "ml",
                    "defaultRate": 680,
                }
            ],
            default_pack_id="pack-10l",
            is_active=True,
            created_at=now,
            updated_at=now,
        ),
    ])
    db.flush()

    db.add(
        LubricantSaleEntryModel(
            id="ls-01",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            shift_code="SH-20261201-E1",
            sale_date="2026-12-01",
            attendant_id="usr-op-01",
            attendant_name="Ramesh Kannan",
            product_id="lub-4t-10w30",
            product_name="2-Wheeler Engine Oil (4T) 10W-30",
            category="Engine Oils",
            sub_category="2-Wheeler Engine Oil (4T)",
            grade_or_variant="10W-30",
            pack_option_id="pack-900ml",
            pack_label="900ml Bottle",
            unit_kind="bottles",
            unit_label="Bottles",
            opening_qty=20,
            closing_qty=14,
            sold_qty=6,
            base_per_unit=900,
            base_unit="ml",
            total_base_quantity=5400,
            unit_rate=380,
            total_amount=2280,
            status="Submitted",
            created_at=now,
            updated_at=now,
            submitted_at=now,
        )
    )

    # 11. Credit, Compliance, Maintenance, Audit, Reconciliation, Verification, Notifications, Settings
    db.add(
        CreditCustomerModel(
            id="cust-01",
            organization_id="dealer-01",
            customer_code="FLT-101",
            customer_name="Sri Sai Logistics Pvt Ltd",
            customer_type="FLEET",
            contact_person="Mahesh Babu",
            phone="+91 98480 99887",
            email="accounts@srisailogistics.in",
            city="Hyderabad",
            state="Telangana",
            credit_limit=500000.0,
            current_outstanding=145000.0,
            status="ACTIVE",
            created_at=now,
            updated_at=now,
        )
    )
    db.flush()
    db.add(
        CreditTransactionModel(
            id="ctx-01",
            organization_id="dealer-01",
            station_id="stn-01",
            customer_id="cust-01",
            transaction_number="CR-2026-001",
            transaction_date="2026-12-01",
            description="Fleet diesel fill - 15 trucks",
            fuel_type="HSD",
            quantity=1515.9,
            unit="Litres",
            amount=145000.0,
            transaction_type="CREDIT_SALE",
            reference_type="SALE",
            reference_id="sale-02-01",
            created_by="usr-mgr-01",
            created_at=now,
        )
    )

    db.add(
        ComplianceDocumentModel(
            id="comp-01",
            organization_id="dealer-01",
            station_id="stn-01",
            document_type="LICENSE",
            document_number="PESO-HYD-2026-091",
            title="PESO Explosive Storage License",
            issuing_authority="Petroleum and Explosives Safety Organisation",
            issue_date="2026-01-01",
            expiry_date="2027-01-01",
            status="ACTIVE",
            version=1,
            uploaded_by="usr-mgr-01",
            uploaded_at=now,
            updated_at=now,
        )
    )

    db.add(
        MaintenanceRecordModel(
            id="mnt-01",
            organization_id="dealer-01",
            station_id="stn-01",
            asset_type="DISPENSER",
            asset_id="dsp-01-02",
            asset_name="Island 2 High-Flow Diesel Bay",
            title="Nozzle swivel seal inspection",
            description="Preventive seal check on N4 high-flow nozzle",
            priority="MEDIUM",
            status="IN_PROGRESS",
            reported_by="usr-mgr-01",
            reported_at=now,
            assigned_to="TechnoFuel Services",
            assigned_at=now,
            started_at=now,
            created_at=now,
            updated_at=now,
        )
    )

    db.add(
        AuditLogModel(
            id="aud-01",
            organization_id="dealer-01",
            station_id="stn-01",
            entity_type="SHIFT",
            entity_id="sh-02",
            action="SUBMITTED",
            description="Evening Forecourt Shift submitted for manager verification.",
            performed_by="Ramesh Kannan",
            performed_at=now,
            severity="LOW",
        )
    )

    db.add(
        ReconciliationRecordModel(
            id="rec-var-01",
            organization_id="dealer-01",
            station_id="stn-01",
            reconciliation_type="METER_VARIANCE",
            reference_type="METER_READING",
            reference_id="mr-02-close",
            shift_id="sh-02",
            attendant_id="usr-op-01",
            attendant_name="Ramesh Kannan",
            expected_value=500.0,
            actual_value=498.5,
            variance=-1.5,
            unit="Litres",
            status="OPEN",
            severity="MEDIUM",
            identified_at=now,
            identified_by="System Reconciliation",
            created_at=now,
            updated_at=now,
        )
    )

    db.add(
        AttendantVerificationModel(
            id="ver-01",
            organization_id="dealer-01",
            station_id="stn-01",
            shift_id="sh-02",
            attendant_id="usr-op-01",
            attendant_name="Ramesh Kannan",
            type="SHIFT",
            submitted_at="2026-12-01T22:05:00Z",
            status="PENDING_VERIFICATION",
            summary="Evening Forecourt Shift (14:00 - 22:00)",
            reference_id="sh-02",
            has_variance=False,
        )
    )

    db.add(
        SystemNotificationModel(
            id="notif-01",
            organization_id="dealer-01",
            station_id="stn-01",
            type="SHIFT_PENDING_VERIFICATION",
            title="Shift Handover Pending Verification",
            message="Evening Forecourt Shift (SH-20261201-E1) submitted by Ramesh Kannan.",
            severity="WARNING",
            status="UNREAD",
            created_at=now,
            recipient_roles=["STATION_MANAGER", "DEALER_OWNER"],
            action_url="/manager/verification",
        )
    )

    db.add(
        UserSettingsModel(
            user_id="usr-dealer-01",
            timezone="Asia/Kolkata",
            language="en-IN",
            notification_preferences={
                "shiftVerification": True,
                "varianceAlerts": True,
                "lowStock": True,
                "deliveryDiscrepancies": True,
                "creditOverdue": True,
                "complianceExpiry": True,
                "maintenanceAlerts": True,
                "reconciliationPending": True,
            },
        )
    )

    db.commit()
