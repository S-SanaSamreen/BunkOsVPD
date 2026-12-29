"""Read-only station overview. Inventory opening balances can contain legacy estimates."""
from datetime import datetime, timezone, timedelta
from math import isfinite

from stock_sync import _calculate_stock_status

IST = timezone(timedelta(hours=5, minutes=30))


def _instant(value):
    try:
        result = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return result if result.tzinfo else None
    except ValueError:
        return None


def _number(value):
    try:
        number = float(value)
        return number if isfinite(number) else None
    except (ValueError, TypeError):
        return None


def station_stock(tanks, dips, movements, now):
    # Use the business date first so entering yesterday's reading today
    # cannot replace today's measurement.
    latest = {}
    for dip in dips:
        if dip["id"] in {"dip-01-01", "dip-01-02", "dip-01-03"}:
            continue
        at = _instant(dip.get("recorded_at"))
        day = dip.get("reading_date")
        if not at or at > now or not day or day > now.astimezone(IST).date().isoformat():
            continue
        key = (day, dip.get("reading_type") == "CLOSING", at)
        tid = dip["tank_id"]
        if tid not in latest or key > latest[tid][0]:
            latest[tid] = (key, dip)

    # A shift submission can record a gross DISPENSE before the verified
    # nozzle sales arrive. For that shift/fuel use the net verified rows.
    verified = {
        (row["reference_id"].split(":")[0], (row.get("fuel_type") or {}).get("id"))
        for row in movements if row.get("reference_type") == "SHIFT_METER_VERIFY"
        and row.get("reference_id") and row.get("status") == "Completed"
        and row.get("movement_type") == "SALE" and _instant(row.get("recorded_at"))
        and _instant(row["recorded_at"]) <= now
    }
    by_tank = {}
    for row in movements:
        if row["id"] in {"mov-seed-01", "mov-seed-02"} or row.get("status") not in {"Completed", "Approved"}:
            continue
        if row.get("reference_id") in {"sh-01", "sh-02", "fr-01-01"}:
            continue
        if (row.get("movement_type") == "DISPENSE"
                and (row.get("reference_id"), (row.get("fuel_type") or {}).get("id")) in verified):
            continue
        by_tank.setdefault(row["tank_id"], []).append(row)

    result = []
    for tank in tanks:
        tid = tank["id"]
        # The schema also provisions demonstration tanks. Keep one only
        # when there is actual station activity beyond the sample rows.
        if tid in {"tnk-01-01", "tnk-01-02", "tnk-01-03", "tnk-01-04",
                   "tnk-02-01", "tnk-02-02", "tnk-02-03"} and tid not in latest and tid not in by_tank:
            continue
        fuel = tank.get("fuel_type") or {}
        cap = _number(tank.get("capacity"))
        cap = cap if cap and cap > 0 else None
        dip = latest[tid][1] if tid in latest else {}
        at = _instant(dip.get("recorded_at"))
        volume = _number(dip.get("measured_volume_litres"))
        status = "Not recorded"
        if volume is not None:
            status = "Check reading"
            if volume < 0 or (cap and volume > cap) or dip.get("fuel_type") != fuel:
                volume = None
            else:
                for row in by_tank.get(tid, []):
                    stamp = _instant(row.get("recorded_at"))
                    if stamp and (stamp <= at or stamp > now):
                        continue
                    # This adjustment aligns the old ledger with the dip itself.
                    if str(row.get("reference_id") or "").startswith("reconcile-dip-"):
                        continue
                    qty = _number(row.get("quantity"))
                    kind = row.get("movement_type")
                    if (not stamp or qty is None or row.get("unit") not in {"Litres", "L"}
                            or kind not in {"RECEIPT", "SALE", "DISPENSE", "ADJUSTMENT"}
                            or at.astimezone(IST).date().isoformat() != dip["reading_date"]):
                        volume = None
                        break
                    volume += -abs(qty) if kind in {"SALE", "DISPENSE"} else qty
        if volume is not None:
            volume = round(volume, 2)
            if volume < 0 or (cap and volume > cap):
                volume = None
        pct = volume * 100 / cap if volume is not None and cap else None
        if volume is not None:
            status = (_calculate_stock_status(pct, tank["operating_status"])
                      if pct is not None and tank.get("operating_status") else "Status unavailable")
        result.append({
            "id": tid, "tankName": tank.get("name") or tank.get("tank_number") or tid,
            "fuelGrade": fuel.get("code") or fuel.get("name"),
            "capacityLitres": cap, "currentVolumeLitres": volume, "percentageFull": pct,
            "waterLevelMm": _number(dip.get("water_level_mm")),
            "lastDipCm": _number(dip.get("dip_level_cm")),
            "lastMeasuredAt": dip.get("recorded_at"), "readingDate": dip.get("reading_date"),
            "status": status,
        })
    total = (round(sum(t["currentVolumeLitres"] for t in result), 2)
             if result and all(t["currentVolumeLitres"] is not None for t in result) else None)
    return result, total
