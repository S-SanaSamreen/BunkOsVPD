from typing import Optional

from sqlalchemy.orm import Session

from app.models.assets import FuelDispenser, FuelNozzle, FuelTank, FuelType
from app.models.core import Station, UserProfile
from app.models.governance import AuditLogModel, CreditCustomerModel, SystemNotificationModel
from app.models.operations import (
    FuelDispensingRecordModel,
    FuelInventoryModel,
    MeterReadingModel,
    PaymentReconciliationModel,
    ShiftModel,
)
from app.permissions.rbac import AuthenticatedContext, get_allowed_station_ids, verify_station_access
from app.services.governance_service import GovernanceService
from app.utils.helpers import round2, utc_now_iso


def _fmt_inr(val: float) -> str:
    return f"₹{val:,.2f}"


class DashboardService:
    @staticmethod
    def get_dealer_dashboard(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> dict:
        allowed = get_allowed_station_ids(user, db)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            target_ids = [station_id]
        else:
            target_ids = allowed or [s.id for s in db.query(Station).all()]

        stations = db.query(Station).filter(Station.id.in_(target_ids)).all() if target_ids else []
        recs = (
            db.query(PaymentReconciliationModel)
            .filter(PaymentReconciliationModel.station_id.in_(target_ids))
            .all()
            if target_ids
            else []
        )
        disp = (
            db.query(FuelDispensingRecordModel)
            .filter(FuelDispensingRecordModel.station_id.in_(target_ids))
            .all()
            if target_ids
            else []
        )
        invs = (
            db.query(FuelInventoryModel)
            .filter(FuelInventoryModel.station_id.in_(target_ids))
            .all()
            if target_ids
            else []
        )
        tanks = (
            db.query(FuelTank).filter(FuelTank.station_id.in_(target_ids)).all()
            if target_ids
            else []
        )
        tank_map = {t.id: t for t in tanks}

        total_sales = round2(sum(float(r.recorded_amount) for r in recs))
        total_vol = round2(sum(float(d.dispensed_quantity or 0) for d in disp))
        total_stock = round2(sum(float(i.closing_stock) for i in invs))
        total_cap = round2(sum(float(i.tank_capacity) for i in invs))
        inv_pct = round2((total_stock / total_cap) * 100) if total_cap > 0 else 0.0

        reconciled_cnt = sum(1 for r in recs if r.status == "Reconciled")
        rec_rate = round2((reconciled_cnt / len(recs)) * 100) if recs else 100.0

        custs = (
            db.query(CreditCustomerModel)
            .filter(CreditCustomerModel.organization_id == user.organization_id)
            .all()
        )
        khata_total = round2(sum(float(c.current_outstanding) for c in custs))

        comp_summary = GovernanceService.get_compliance_summary(db, user, station_id=station_id)
        comp_health = (
            round2((comp_summary.active / comp_summary.totalDocuments) * 100)
            if comp_summary.totalDocuments > 0
            else 100.0
        )

        # Payment breakdown
        pay_map = {"CASH": 0.0, "UPI": 0.0, "CARD": 0.0, "OTHER": 0.0}
        for r in recs:
            for item in (r.payment_breakdown or []):
                m = item.get("method", "OTHER")
                pay_map[m] = pay_map.get(m, 0.0) + float(item.get("amount", 0))
        pay_total = sum(pay_map.values()) or 1.0
        payment_breakdown = [
            {
                "method": m,
                "label": m,
                "amount": round2(amt),
                "percentage": round2((amt / pay_total) * 100),
                "transactionCount": max(1, int(amt / 450)) if amt > 0 else 0,
            }
            for m, amt in pay_map.items()
            if amt > 0
        ]

        # Fuel volume by grade
        grade_vol: dict[str, float] = {}
        grade_rev: dict[str, float] = {}
        for d in disp:
            code = (d.fuel_type or {}).get("code", "MS")
            grade_vol[code] = grade_vol.get(code, 0.0) + float(d.dispensed_quantity or 0)
            grade_rev[code] = grade_rev.get(code, 0.0) + float(d.gross_amount or 0)

        tanks_summary = []
        for inv in invs:
            t = tank_map.get(inv.tank_id)
            tanks_summary.append(
                {
                    "id": inv.tank_id,
                    "tankName": t.name if t else inv.tank_id,
                    "fuelGrade": (inv.fuel_type or {}).get("code", "MS"),
                    "capacityLitres": float(inv.tank_capacity),
                    "currentVolumeLitres": float(inv.closing_stock),
                    "percentageFull": float(inv.stock_level_percentage),
                    "waterLevelMm": 0.0,
                    "lastDipCm": round2((float(inv.stock_level_percentage) / 100.0) * 250.0),
                    "lastMeasuredAt": inv.last_updated_at,
                    "status": inv.stock_status if inv.stock_status in ("Normal", "Low", "Critical") else "Normal",
                }
            )

        station_perfs = []
        for st in stations:
            st_recs = [r for r in recs if r.station_id == st.id]
            st_disp = [d for d in disp if d.station_id == st.id]
            st_rev = round2(sum(float(r.recorded_amount) for r in st_recs))
            st_vol = round2(sum(float(d.dispensed_quantity or 0) for d in st_disp))
            disp_cnt = db.query(FuelDispenser).filter(FuelDispenser.station_id == st.id).count()
            noz_cnt = db.query(FuelNozzle).filter(FuelNozzle.station_id == st.id).count()
            station_perfs.append(
                {
                    "id": st.id,
                    "name": st.name,
                    "code": st.code,
                    "location": f"{st.city}, {st.state}",
                    "todayVolumeLitres": st_vol,
                    "todayRevenue": st_rev,
                    "dispenserCount": disp_cnt,
                    "activeNozzles": noz_cnt,
                    "varianceLitres": 0.0,
                    "reconciliationStatus": "Completed" if st_recs and all(r.status == "Reconciled" for r in st_recs) else "Pending",
                    "alertsCount": 0,
                }
            )

        notifs = (
            db.query(SystemNotificationModel)
            .filter(SystemNotificationModel.organization_id == user.organization_id)
            .order_by(SystemNotificationModel.created_at.desc())
            .limit(5)
            .all()
        )
        audits = (
            db.query(AuditLogModel)
            .filter(AuditLogModel.organization_id == user.organization_id)
            .order_by(AuditLogModel.performed_at.desc())
            .limit(6)
            .all()
        )

        return {
            "stationId": station_id,
            "dateRange": "Last 7 Days",
            "metrics": {
                "totalSales": {
                    "id": "total-sales",
                    "title": "Total Sales",
                    "value": _fmt_inr(total_sales),
                    "rawNumericValue": total_sales,
                },
                "fuelVolume": {
                    "id": "fuel-volume",
                    "title": "Fuel Volume Dispensed",
                    "value": f"{total_vol:,.2f} L",
                    "rawNumericValue": total_vol,
                },
                "inventoryLevel": {
                    "id": "inventory-level",
                    "title": "Tank Inventory Fill",
                    "value": f"{inv_pct:.1f}%",
                    "rawNumericValue": inv_pct,
                },
                "reconciliationRate": {
                    "id": "reconciliation-rate",
                    "title": "Reconciliation Rate",
                    "value": f"{rec_rate:.1f}%",
                    "rawNumericValue": rec_rate,
                },
                "fleetKhataReceivables": {
                    "id": "fleet-khata",
                    "title": "Fleet Khata Receivables",
                    "value": _fmt_inr(khata_total),
                    "rawNumericValue": khata_total,
                },
                "complianceHealth": {
                    "id": "compliance-health",
                    "title": "Compliance Health",
                    "value": f"{comp_health:.0f}%",
                    "rawNumericValue": comp_health,
                },
            },
            "paymentBreakdown": payment_breakdown,
            "fuelVolumeByGrade": [
                {"label": k, "value": round2(v)} for k, v in grade_vol.items()
            ]
            or [{"label": "MS", "value": 0}],
            "salesTrend": [
                {"label": r.shift_id, "value": float(r.recorded_amount)} for r in recs[:7]
            ]
            or [{"label": "Today", "value": total_sales}],
            "tanksSummary": tanks_summary,
            "stationPerformances": station_perfs,
            "alerts": [
                {
                    "id": n.id,
                    "title": n.title,
                    "description": n.message,
                    "severity": "critical" if n.severity == "CRITICAL" else ("warning" if n.severity == "WARNING" else "info"),
                    "category": "reconciliation",
                    "timestamp": n.created_at,
                    "actionHref": n.action_url,
                    "stationId": n.station_id,
                }
                for n in notifs
            ],
            "recentActivities": [
                {
                    "id": a.id,
                    "title": f"{a.entity_type} {a.action}",
                    "description": a.description,
                    "timestamp": a.performed_at,
                    "actorName": a.performed_by,
                    "type": "audit",
                    "status": "Completed",
                }
                for a in audits
            ],
            "lastRefreshedAt": utc_now_iso(),
        }

    @staticmethod
    def get_manager_dashboard(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> dict:
        target_id = station_id or user.primary_station_id
        if not target_id:
            allowed = get_allowed_station_ids(user, db) or []
            target_id = allowed[0] if allowed else "stn-01"
        verify_station_access(user, target_id, db)

        st = db.query(Station).filter(Station.id == target_id).first()
        shifts = (
            db.query(ShiftModel)
            .filter(ShiftModel.station_id == target_id)
            .order_by(ShiftModel.shift_date.desc())
            .all()
        )
        active = next((s for s in shifts if s.status == "Open"), shifts[0] if shifts else None)
        recs = db.query(PaymentReconciliationModel).filter(PaymentReconciliationModel.station_id == target_id).all()
        disp = db.query(FuelDispensingRecordModel).filter(FuelDispensingRecordModel.station_id == target_id).all()
        invs = db.query(FuelInventoryModel).filter(FuelInventoryModel.station_id == target_id).all()
        tanks = {t.id: t for t in db.query(FuelTank).filter(FuelTank.station_id == target_id).all()}

        today_sales = round2(sum(float(r.recorded_amount) for r in recs))
        fuel_dispensed = round2(sum(float(d.dispensed_quantity or 0) for d in disp))
        opening_stock = round2(sum(float(i.opening_stock) for i in invs))
        reconciled_cash = round2(sum(float(r.recorded_amount) for r in recs if r.status == "Reconciled"))
        variance_amt = round2(sum(float(r.variance) for r in recs))

        attendant_roster = []
        if active:
            for att_id in (active.attendant_ids or []):
                u = db.query(UserProfile).filter(UserProfile.id == att_id).first()
                open_sub = (
                    db.query(MeterReadingModel)
                    .filter(
                        MeterReadingModel.shift_id == active.id,
                        MeterReadingModel.recorded_by == att_id,
                        MeterReadingModel.reading_type == "OPENING",
                    )
                    .count()
                    > 0
                )
                close_sub = (
                    db.query(MeterReadingModel)
                    .filter(
                        MeterReadingModel.shift_id == active.id,
                        MeterReadingModel.recorded_by == att_id,
                        MeterReadingModel.reading_type == "CLOSING",
                    )
                    .count()
                    > 0
                )
                attendant_roster.append(
                    {
                        "operatorId": att_id,
                        "operatorName": u.full_name if u else att_id,
                        "bay": "Forecourt Bay 1",
                        "nozzles": "MPD-01",
                        "openingSubmitted": open_sub,
                        "closingSubmitted": close_sub,
                        "cashCollected": 0,
                        "status": "Active",
                    }
                )

        return {
            "stationId": target_id,
            "stationName": st.name if st else target_id,
            "activeShift": {
                "id": active.id if active else "none",
                "shiftCode": "Shift A",
                "startTime": active.start_time if active else "06:00",
                "endTime": active.end_time if active else "14:00",
                "managerName": user.full_name,
                "attendantCount": len(active.attendant_ids or []) if active else 0,
                "activeNozzlesCount": db.query(FuelNozzle).filter(FuelNozzle.station_id == target_id, FuelNozzle.status == "Active").count(),
                "totalFuelDispensedLitres": fuel_dispensed,
                "grossSalesAmount": today_sales,
                "cashCollectedAmount": 0.0,
                "digitalPaymentsAmount": 0.0,
                "creditSalesAmount": 0.0,
                "varianceAmount": variance_amt,
                "status": "Active" if active and active.status == "Open" else "Pending",
            },
            "metrics": {
                "todaySales": {"id": "today-sales", "title": "Today Sales", "value": _fmt_inr(today_sales), "rawNumericValue": today_sales},
                "fuelDispensed": {"id": "fuel-dispensed", "title": "Fuel Dispensed", "value": f"{fuel_dispensed:,.2f} L", "rawNumericValue": fuel_dispensed},
                "openingDipStock": {"id": "opening-stock", "title": "Opening Dip Stock", "value": f"{opening_stock:,.2f} L", "rawNumericValue": opening_stock},
                "activeAttendants": {"id": "attendants", "title": "Active Attendants", "value": str(len(attendant_roster)), "rawNumericValue": len(attendant_roster)},
                "cashReconciled": {"id": "reconciled", "title": "Reconciled Amount", "value": _fmt_inr(reconciled_cash), "rawNumericValue": reconciled_cash},
                "dipVariance": {"id": "variance", "title": "Net Variance", "value": _fmt_inr(variance_amt), "rawNumericValue": variance_amt},
            },
            "hourlyDispenseTrend": [
                {"label": d.nozzle_id, "value": float(d.dispensed_quantity or 0)} for d in disp[:8]
            ]
            or [{"label": "08:00", "value": fuel_dispensed}],
            "tanks": [
                {
                    "id": i.tank_id,
                    "tankName": tanks[i.tank_id].name if i.tank_id in tanks else i.tank_id,
                    "fuelGrade": (i.fuel_type or {}).get("code", "MS"),
                    "capacityLitres": float(i.tank_capacity),
                    "currentVolumeLitres": float(i.closing_stock),
                    "percentageFull": float(i.stock_level_percentage),
                    "waterLevelMm": 0.0,
                    "lastDipCm": round2((float(i.stock_level_percentage) / 100.0) * 250.0),
                    "lastMeasuredAt": i.last_updated_at,
                    "status": i.stock_status if i.stock_status in ("Normal", "Low", "Critical") else "Normal",
                }
                for i in invs
            ],
            "attendantRoster": attendant_roster,
            "alerts": [],
            "recentActivities": [],
            "lastRefreshedAt": utc_now_iso(),
        }

    @staticmethod
    def get_attendant_dashboard(db: Session, user: AuthenticatedContext) -> dict:
        station_id = user.primary_station_id or "stn-01"
        st = db.query(Station).filter(Station.id == station_id).first()
        shifts = (
            db.query(ShiftModel)
            .filter(ShiftModel.station_id == station_id)
            .order_by(ShiftModel.shift_date.desc())
            .all()
        )
        my_shift = next(
            (s for s in shifts if user.user_id in (s.attendant_ids or []) and s.status == "Open"),
            shifts[0] if shifts else None,
        )
        nozzles = db.query(FuelNozzle).filter(FuelNozzle.station_id == station_id).all()
        ft_map = {ft.id: ft for ft in db.query(FuelType).all()}
        disp_rows = (
            db.query(FuelDispensingRecordModel)
            .filter(FuelDispensingRecordModel.station_id == station_id, FuelDispensingRecordModel.recorded_by == user.user_id)
            .all()
        )
        my_vol = round2(sum(float(d.dispensed_quantity or 0) for d in disp_rows))
        recs = (
            db.query(PaymentReconciliationModel)
            .filter(PaymentReconciliationModel.station_id == station_id, PaymentReconciliationModel.recorded_by == user.user_id)
            .all()
        )
        cash_total = 0.0
        digital_total = 0.0
        for r in recs:
            for item in (r.payment_breakdown or []):
                if item.get("method") == "CASH":
                    cash_total += float(item.get("amount", 0))
                else:
                    digital_total += float(item.get("amount", 0))

        return {
            "operatorId": user.user_id,
            "operatorName": user.full_name,
            "stationName": st.name if st else station_id,
            "stationCode": st.code if st else "STN",
            "currentShift": {
                "shiftCode": my_shift.shift_code if my_shift else "NO-SHIFT",
                "timing": f"{my_shift.start_time} - {my_shift.end_time}" if my_shift else "-",
                "status": "Active" if my_shift and my_shift.status == "Open" else "Pending",
                "elapsedTime": "Active",
            },
            "dutyAssignment": {
                "operatorId": user.user_id,
                "operatorName": user.full_name,
                "shiftCode": my_shift.shift_code if my_shift else "NO-SHIFT",
                "stationName": st.name if st else station_id,
                "dispenserBay": "Forecourt Bay 1",
                "assignedNozzles": [
                    {
                        "id": n.id,
                        "nozzleName": n.nozzle_number,
                        "fuelGrade": ft_map[n.fuel_type_id].code if n.fuel_type_id in ft_map else "MS",
                        "openingMeterReading": 0.0,
                        "status": "Active",
                    }
                    for n in nozzles[:4]
                ],
                "totalCashCollected": round2(cash_total),
                "totalUpiCollected": round2(digital_total),
                "totalCardCollected": 0.0,
                "handoverSubmitted": bool(my_shift and my_shift.status in ("Submitted", "Verified", "Closed")),
                "handoverVerified": bool(my_shift and my_shift.status in ("Verified", "Closed")),
            },
            "metrics": {
                "myVolumeDispensed": {"id": "vol", "title": "My Volume Dispensed", "value": f"{my_vol:,.2f} L", "rawNumericValue": my_vol},
                "totalVehiclesServed": {"id": "vehicles", "title": "Records Logged", "value": str(len(disp_rows)), "rawNumericValue": len(disp_rows)},
                "cashInHand": {"id": "cash", "title": "Cash Recorded", "value": _fmt_inr(cash_total), "rawNumericValue": cash_total},
                "digitalSlipPayments": {"id": "digital", "title": "Digital Payments", "value": _fmt_inr(digital_total), "rawNumericValue": digital_total},
            },
            "recentSlips": [],
            "alerts": [],
            "lastRefreshedAt": utc_now_iso(),
        }
