"""Offline regression tests. The table double supports reads only."""
import unittest
from datetime import datetime, timedelta
from types import SimpleNamespace
from unittest.mock import patch

from fastapi import HTTPException
from manager_stock import IST, station_stock
from routers import insights


class Query:
    def __init__(self, rows):
        self.data = rows

    def select(self, *_):
        return self

    def eq(self, key, value):
        self.data = [r for r in self.data if r.get(key) == value]
        return self

    def in_(self, key, values):
        self.data = [r for r in self.data if r.get(key) in values]
        return self

    def or_(self, conditions):
        terms = [term.split(".eq.") for term in conditions.split(",")]
        self.data = [r for r in self.data if any(r.get(key) == value for key, value in terms)]
        return self

    def order(self, *args, **kwargs):
        return self

    def range(self, start, end):
        return Query(self.data[start:end + 1])

    def limit(self, count):
        return Query(self.data[:count])

    def execute(self):
        return self


class OverviewTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime.now(IST)
        self.day = self.now.date().isoformat()
        self.tank = dict(id="t", station_id="a", name="Tank", capacity=1000,
                         fuel_type={"code": "HSD"}, operating_status="Open")
        self.dip = dict(id="reading", station_id="a", tank_id="t", measured_volume_litres=0,
                        recorded_at=self.now.isoformat(), reading_date=self.day, fuel_type={"code": "HSD"})
        self.db = dict(stations=[dict(id="a", name="Station")], tanks=[self.tank],
                       fuel_inventory=[dict(tank_id="t", station_id="a", closing_stock=600)])
        self.enterContext(patch.object(insights, "supabase",
                          SimpleNamespace(table=lambda name: Query(self.db.get(name, [])))))
        self.enterContext(patch.object(insights, "visible_notifications", return_value=[]))

    def read(self):
        return insights._manager_dashboard("a", {"id": "manager"})

    def test_second_page(self):
        self.db["shifts"] = [dict(id="today", station_id="a", status="Open", shift_date=self.day)]
        self.db["payment_reconciliations"] = [
            dict(id=str(i), station_id="a", shift_id="today", status="Submitted", recorded_amount=1)
            for i in range(501)]
        self.assertEqual(self.read()["metrics"]["todaySales"]["rawNumericValue"], 501)

    def test_old_shift_is_not_today(self):
        self.db["shifts"] = [dict(id="old", station_id="a", status="Closed", shift_date="2020-01-01")]
        self.db["payment_reconciliations"] = [dict(id="pay", station_id="a", shift_id="old",
                                                   status="Submitted", recorded_amount=90)]
        self.assertIsNone(self.read()["metrics"]["todaySales"]["rawNumericValue"])

    def test_unknown_station(self):
        with self.assertRaises(HTTPException) as error:
            insights._manager_dashboard("missing", {})
        self.assertEqual(error.exception.status_code, 404)

    def test_legacy_stock_and_examples_are_not_readings(self):
        self.db.update(dip_readings=[dict(self.dip, id="dip-01-01", measured_volume_litres=600)],
                       shifts=[dict(id="sh-01", station_id="a", status="Open", shift_date=self.day)],
                       payment_reconciliations=[dict(id="pr-01", station_id="a", status="Submitted", recorded_amount=99)])
        data = self.read()
        self.assertIsNone(data["activeShift"]["shiftCode"])
        self.assertEqual(data["metrics"]["todaySales"]["value"], "Not recorded")
        self.assertIsNone(data["tanks"][0]["currentVolumeLitres"])
        self.assertEqual(data["tanks"][0]["status"], "Not recorded")
        self.assertIsNone(data["metrics"]["openingDipStock"]["rawNumericValue"])

    def test_real_zero_and_station_isolation(self):
        self.db["dip_readings"] = [self.dip]
        self.db["tanks"].append(dict(self.tank, station_id="b", id="other"))
        data = self.read()
        self.assertEqual(len(data["tanks"]), 1)
        self.assertEqual(data["tanks"][0]["status"], "Critical")
        self.assertEqual(data["metrics"]["openingDipStock"]["rawNumericValue"], 0)
        self.assertIsNone(data["tanks"][0]["waterLevelMm"])

    def test_partial_stock_does_not_show_as_total(self):
        self.db["tanks"].append(dict(self.tank, id="second"))
        self.db["dip_readings"] = [dict(self.dip, measured_volume_litres=600)]
        data = self.read()
        self.assertEqual(data["tanks"][0]["percentageFull"], 60)
        self.assertEqual(data["metrics"]["openingDipStock"]["value"], "Incomplete")

    def test_movements_after_measurement(self):
        later = self.now + timedelta(seconds=2)
        move = dict(id="r", tank_id="t", status="Completed", quantity=100, unit="Litres",
                    movement_type="RECEIPT", recorded_at=later.isoformat())
        movements = [move, dict(move, id="s", movement_type="SALE", quantity=-20),
                     dict(move, id="a", status="Approved", movement_type="ADJUSTMENT", quantity=-5),
                     dict(move, id="old", recorded_at=self.now.isoformat()),
                     dict(move, id="rev", status="Reversed")]
        tanks, total = station_stock([self.tank], [self.dip], movements, later)
        self.assertEqual(total, 75)
        self.assertEqual(tanks[0]["percentageFull"], 7.5)

    def test_verified_sale_replaces_shift_deduction(self):
        later = self.now + timedelta(seconds=1)
        sale = dict(id="sale", tank_id="t", status="Completed", quantity=-20, unit="Litres",
                    movement_type="SALE", recorded_at=later.isoformat(),
                    reference_type="SHIFT_METER_VERIFY", reference_id="real:n1")
        gross = dict(sale, id="gross", movement_type="DISPENSE", quantity=25,
                     reference_type="SHIFT", reference_id="real")
        _, total = station_stock([self.tank], [dict(self.dip, measured_volume_litres=500)],
                                 [gross, sale], later)
        self.assertEqual(total, 480)

    def test_nozzle_fallback_does_not_duplicate_meter_pair(self):
        self.test_shift_payments_and_meter_totals()
        row = dict(id="f1", station_id="a", shift_id="real", status="Submitted",
                   nozzle_id="n", dispensed_quantity=6)
        self.db["fuel_dispensing_records"] = [row, dict(row, id="f2", nozzle_id="n2", dispensed_quantity=2)]
        self.assertEqual(self.read()["metrics"]["fuelDispensed"]["rawNumericValue"], 7)

    def test_invalid_reading(self):
        self.db["dip_readings"] = [dict(self.dip, measured_volume_litres=1001)]
        self.assertEqual(self.read()["tanks"][0]["status"], "Check reading")

    def test_shift_payments_and_meter_totals(self):
        shift = dict(id="real", station_id="a", shift_date=self.day, status="Open", attendant_ids=["op"])
        entry = dict(shift_id="real", station_id="a", status="Submitted", recorded_by="op")
        self.db.update(shifts=[shift], users=[dict(id="op", role="PUMP_OPERATOR", full_name="A")],
                       payment_reconciliations=[dict(entry, id="pay", recorded_amount=50,
                                                     payment_breakdown=[dict(method="CASH", amount=50)]),
                                                dict(entry, id="draft", status="Draft", recorded_amount=20)],
                       meter_readings=[dict(entry, id="m", nozzle_id="n", reading_type="OPENING", reading_value=10),
                                       dict(entry, id="c", nozzle_id="n", reading_type="CLOSING",
                                            reading_value=16, pump_testing_litres=1)])
        data = self.read()
        self.assertEqual(data["metrics"]["fuelDispensed"]["rawNumericValue"], 5)
        self.assertTrue(data["attendantRoster"][0]["closingSubmitted"])
        self.assertEqual(data["metrics"]["todaySales"]["rawNumericValue"], 50)
        self.assertEqual(data["collectionMethods"], ["CASH"])
        self.assertEqual(len(data["paymentCollections"]), 1)
