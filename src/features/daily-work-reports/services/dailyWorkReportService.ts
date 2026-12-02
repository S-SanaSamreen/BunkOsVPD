import {
  BunkReportInfo,
  CompiledWorkReport,
  ConsolidatedDailySummaryRow,
  DailyWorkDayRecord,
  EmployeeActivityItem,
  FinancialSummaryData,
  FuelSalesSummary,
  FuelStockRow,
  LubricantSaleReportRow,
  OperatingExpenseRow,
  PaymentCollectionRow,
  ReportPeriodType,
  ShiftClosingStatus,
  ShiftNameType,
  ShiftReportItem,
} from "@/types/daily-work-reports";
import { FuelStationSummary } from "@/types/station";
import {
  DEFAULT_STATION_PROFILE,
  EXPENSE_TEMPLATES,
  REPORT_LUBRICANT_CATALOG,
  REPORT_PERIOD_OPTIONS,
  STATION_PROFILES,
} from "@/mocks/daily-work-reports/dailyWorkReportsMockData";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Parse YYYY-MM-DD into a local Date (noon to avoid DST edge cases).
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * Format Date to YYYY-MM-DD in local calendar.
 */
export function formatLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Format YYYY-MM-DD for human display (e.g., 02 Dec 2026).
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "-";
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function addDaysISO(dateStr: string, deltaDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDateISO(d);
}

export function getDaysInMonth(year: number, monthOneBased: number): number {
  return new Date(year, monthOneBased, 0).getDate();
}

export function getMonthDateRange(year: number, monthOneBased: number): {
  fromDate: string;
  toDate: string;
  totalDays: number;
} {
  const days = getDaysInMonth(year, monthOneBased);
  const mm = String(monthOneBased).padStart(2, "0");
  const dd = String(days).padStart(2, "0");
  return {
    fromDate: `${year}-${mm}-01`,
    toDate: `${year}-${mm}-${dd}`,
    totalDays: days,
  };
}

export function getSuggestedRangeForType(
  type: ReportPeriodType,
  anchorDate: string,
  month?: number,
  year?: number
): { fromDate: string; toDate: string } {
  const anchor = anchorDate || formatLocalDateISO(new Date());
  switch (type) {
    case "ONE_DAY":
      return { fromDate: anchor, toDate: anchor };
    case "THREE_DAY":
      return { fromDate: addDaysISO(anchor, -2), toDate: anchor };
    case "SEVEN_DAY":
      return { fromDate: addDaysISO(anchor, -6), toDate: anchor };
    case "FIFTEEN_DAY":
      return { fromDate: addDaysISO(anchor, -14), toDate: anchor };
    case "MONTHLY": {
      const parsed = parseLocalDate(anchor);
      const y = year ?? parsed.getFullYear();
      const m = month ?? parsed.getMonth() + 1;
      const range = getMonthDateRange(y, m);
      return { fromDate: range.fromDate, toDate: range.toDate };
    }
    case "CUSTOM":
    default:
      return { fromDate: addDaysISO(anchor, -6), toDate: anchor };
  }
}

export function enumerateDatesInclusive(fromDate: string, toDate: string): string[] {
  if (!fromDate || !toDate) return [];
  const start = parseLocalDate(fromDate);
  const end = parseLocalDate(toDate);
  if (end.getTime() < start.getTime()) return [];

  const dates: string[] = [];
  const cursor = new Date(start.getTime());
  // Cap safety at 366 days to prevent runaway loops on invalid manual input
  let guard = 0;
  while (cursor.getTime() <= end.getTime() && guard < 366) {
    dates.push(formatLocalDateISO(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return dates;
}

export function getInclusiveDayCount(fromDate: string, toDate: string): number {
  if (!fromDate || !toDate) return 0;
  const start = parseLocalDate(fromDate);
  const end = parseLocalDate(toDate);
  if (end.getTime() < start.getTime()) return 0;
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededFactor(seed: number, salt: number, min: number, max: number): number {
  const x = Math.sin(seed * 0.001 + salt * 17.37) * 10000;
  const frac = x - Math.floor(x);
  return min + frac * (max - min);
}

function buildDayRecord(
  dateStr: string,
  stationId: string,
  prevPetrolClosing?: number,
  prevDieselClosing?: number
): DailyWorkDayRecord {
  const profile = STATION_PROFILES[stationId] || DEFAULT_STATION_PROFILE;
  const seed = hashSeed(`${stationId}:${dateStr}`);
  const dayOfWeek = parseLocalDate(dateStr).getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const weekendBoost = isWeekend ? 1.09 : 0.98;

  // Deterministic fuel volumes
  const petrolQty = round2(
    profile.basePetrolLitres * weekendBoost * seededFactor(seed, 1, 0.91, 1.12)
  );
  const dieselQty = round2(
    profile.baseDieselLitres * weekendBoost * seededFactor(seed, 2, 0.9, 1.14)
  );

  const petrolRevenue = round2(petrolQty * profile.petrolRate);
  const dieselRevenue = round2(dieselQty * profile.dieselRate);
  const totalFuelRevenue = round2(petrolRevenue + dieselRevenue);

  const fuelSales: FuelSalesSummary = {
    petrolQtyLitres: petrolQty,
    dieselQtyLitres: dieselQty,
    totalFuelQtyLitres: round2(petrolQty + dieselQty),
    petrolRatePerLitre: profile.petrolRate,
    dieselRatePerLitre: profile.dieselRate,
    petrolRevenue,
    dieselRevenue,
    totalFuelRevenue,
  };

  // Fuel stock chaining & realistic tanker decantations
  let petrolOpening =
    prevPetrolClosing !== undefined
      ? prevPetrolClosing
      : round2(profile.petrolTankCapacity * seededFactor(seed, 3, 0.45, 0.72));
  let dieselOpening =
    prevDieselClosing !== undefined
      ? prevDieselClosing
      : round2(profile.dieselTankCapacity * seededFactor(seed, 4, 0.48, 0.75));

  const petrolReceived =
    petrolOpening < profile.petrolTankCapacity * 0.38 || seed % 5 === 0 ? 12000 : 0;
  const dieselReceived =
    dieselOpening < profile.dieselTankCapacity * 0.4 || seed % 4 === 0 ? 20000 : 0;

  // Ensure opening stock stays sufficient for the day if first day
  if (prevPetrolClosing === undefined && petrolOpening + petrolReceived < petrolQty + 2500) {
    petrolOpening = round2(petrolQty + 8500);
  }
  if (prevDieselClosing === undefined && dieselOpening + dieselReceived < dieselQty + 4000) {
    dieselOpening = round2(dieselQty + 12500);
  }

  const petrolAvail = round2(petrolOpening + petrolReceived);
  const petrolClosing = round2(Math.max(0, petrolAvail - petrolQty));

  const dieselAvail = round2(dieselOpening + dieselReceived);
  const dieselClosing = round2(Math.max(0, dieselAvail - dieselQty));

  const fuelStock: FuelStockRow[] = [
    {
      fuelType: "Petrol (MS)",
      openingStock: petrolOpening,
      fuelReceived: petrolReceived,
      totalAvailableStock: petrolAvail,
      fuelSold: petrolQty,
      closingStock: petrolClosing,
    },
    {
      fuelType: "Diesel (HSD)",
      openingStock: dieselOpening,
      fuelReceived: dieselReceived,
      totalAvailableStock: dieselAvail,
      fuelSold: dieselQty,
      closingStock: dieselClosing,
    },
    {
      fuelType: "Total Fuel",
      openingStock: round2(petrolOpening + dieselOpening),
      fuelReceived: round2(petrolReceived + dieselReceived),
      totalAvailableStock: round2(petrolAvail + dieselAvail),
      fuelSold: round2(petrolQty + dieselQty),
      closingStock: round2(petrolClosing + dieselClosing),
    },
  ];

  // Lubricant sales
  const stationMult = profile.basePetrolLitres / 5500;
  const lubricantSales: LubricantSaleReportRow[] = REPORT_LUBRICANT_CATALOG.map(
    (item, idx) => {
      const qty = Math.max(
        1,
        Math.round(
          item.baseDailyQty * stationMult * seededFactor(seed, 10 + idx, 0.7, 1.35)
        )
      );
      return {
        id: item.id,
        productName: item.productName,
        brand: item.brand,
        packSize: item.packSize,
        quantitySold: qty,
        sellingPrice: item.sellingPrice,
        totalSalesAmount: round2(qty * item.sellingPrice),
      };
    }
  );
  const totalLubricantQty = lubricantSales.reduce((acc, l) => acc + l.quantitySold, 0);
  const totalLubricantRevenue = round2(
    lubricantSales.reduce((acc, l) => acc + l.totalSalesAmount, 0)
  );

  const totalRevenue = round2(totalFuelRevenue + totalLubricantRevenue);

  // Operating expenses
  const expenses: OperatingExpenseRow[] = EXPENSE_TEMPLATES.map((tpl, idx) => {
    const amount = round2(
      tpl.baseAmount * stationMult * seededFactor(seed, 30 + idx, 0.85, 1.18)
    );
    return {
      id: `${tpl.id}-${dateStr}`,
      category: tpl.category,
      description: tpl.description,
      voucherNo: `VCH-${dateStr.replace(/-/g, "").slice(2)}-${String(idx + 1).padStart(2, "0")}`,
      amount,
    };
  });
  const operatingExpenses = round2(expenses.reduce((acc, e) => acc + e.amount, 0));
  const netSummary = round2(totalRevenue - operatingExpenses);
  const netMarginPercent =
    totalRevenue > 0 ? round2((netSummary / totalRevenue) * 100) : 0;

  const financialSummary: FinancialSummaryData = {
    totalFuelRevenue,
    totalLubricantRevenue,
    totalRevenue,
    operatingExpenses,
    netSummary,
    netMarginPercent,
  };

  // Payment Collection Summary (reconciles exactly to totalRevenue)
  const cashPct = seededFactor(seed, 40, 0.31, 0.37);
  const upiPct = seededFactor(seed, 41, 0.33, 0.39);
  const cardPct = seededFactor(seed, 42, 0.14, 0.19);
  const cashAmt = round2(totalRevenue * cashPct);
  const upiAmt = round2(totalRevenue * upiPct);
  const cardAmt = round2(totalRevenue * cardPct);
  const creditAmt = round2(totalRevenue - cashAmt - upiAmt - cardAmt);

  const paymentSummary: PaymentCollectionRow[] = [
    {
      method: "Cash",
      transactionCount: Math.round(seededFactor(seed, 43, 180, 290)),
      amount: cashAmt,
      percentage: round2((cashAmt / totalRevenue) * 100),
    },
    {
      method: "UPI / QR",
      transactionCount: Math.round(seededFactor(seed, 44, 240, 380)),
      amount: upiAmt,
      percentage: round2((upiAmt / totalRevenue) * 100),
    },
    {
      method: "Card / POS",
      transactionCount: Math.round(seededFactor(seed, 45, 75, 145)),
      amount: cardAmt,
      percentage: round2((cardAmt / totalRevenue) * 100),
    },
    {
      method: "Fleet Credit (Khata)",
      transactionCount: Math.round(seededFactor(seed, 46, 20, 48)),
      amount: creditAmt,
      percentage: round2((creditAmt / totalRevenue) * 100),
    },
  ];

  // Shift-Wise Reports (3 shifts summing exactly to day's volumes & revenue)
  const mPetrolShare = seededFactor(seed, 50, 0.41, 0.45);
  const aPetrolShare = seededFactor(seed, 51, 0.34, 0.38);
  const mDieselShare = seededFactor(seed, 52, 0.38, 0.42);
  const aDieselShare = seededFactor(seed, 53, 0.33, 0.37);

  const mPetrolQty = round2(petrolQty * mPetrolShare);
  const aPetrolQty = round2(petrolQty * aPetrolShare);
  const nPetrolQty = round2(petrolQty - mPetrolQty - aPetrolQty);

  const mDieselQty = round2(dieselQty * mDieselShare);
  const aDieselQty = round2(dieselQty * aDieselShare);
  const nDieselQty = round2(dieselQty - mDieselQty - aDieselQty);

  const mPetrolRev = round2(mPetrolQty * profile.petrolRate);
  const aPetrolRev = round2(aPetrolQty * profile.petrolRate);
  const nPetrolRev = round2(petrolRevenue - mPetrolRev - aPetrolRev);

  const mDieselRev = round2(mDieselQty * profile.dieselRate);
  const aDieselRev = round2(aDieselQty * profile.dieselRate);
  const nDieselRev = round2(dieselRevenue - mDieselRev - aDieselRev);

  const mLubeRev = round2(totalLubricantRevenue * 0.45);
  const aLubeRev = round2(totalLubricantRevenue * 0.4);
  const nLubeRev = round2(totalLubricantRevenue - mLubeRev - aLubeRev);

  const todayISO = formatLocalDateISO(new Date());
  const isToday = dateStr === todayISO;
  const isFuture = dateStr > todayISO;

  const getShiftStatus = (shift: ShiftNameType): ShiftClosingStatus => {
    if (isFuture) return "Open";
    if (isToday) {
      if (shift === "Morning Shift") return "Verified";
      if (shift === "Afternoon Shift") return "Under Verification";
      return "Open";
    }
    return shift === "Night Shift" && seed % 7 === 0 ? "Closed" : "Verified";
  };

  const shiftEmployees = (shift: ShiftNameType) =>
    profile.employees
      .filter((e) => e.shift === shift)
      .map((e) => e.employeeName);

  const buildShift = (
    id: string,
    shiftName: ShiftNameType,
    timings: string,
    pQty: number,
    pRev: number,
    dQty: number,
    dRev: number,
    lRev: number,
    notes: string
  ): ShiftReportItem => {
    const totalShiftRev = round2(pRev + dRev + lRev);
    const cash = round2(totalShiftRev * 0.34);
    const digital = round2(totalShiftRev * 0.51);
    const credit = round2(totalShiftRev - cash - digital);
    return {
      id,
      shiftName,
      timings,
      assignedEmployees: shiftEmployees(shiftName),
      petrolQtyLitres: pQty,
      petrolRevenue: pRev,
      dieselQtyLitres: dQty,
      dieselRevenue: dRev,
      lubricantRevenue: lRev,
      totalShiftRevenue: totalShiftRev,
      closingStatus: getShiftStatus(shiftName),
      cashCollected: cash,
      digitalCollected: digital,
      creditSales: credit,
      notes,
    };
  };

  const shifts: ShiftReportItem[] = [
    buildShift(
      `sh-${dateStr}-m`,
      "Morning Shift",
      "06:00 AM – 02:00 PM",
      mPetrolQty,
      mPetrolRev,
      mDieselQty,
      mDieselRev,
      mLubeRev,
      "Morning commuter & commercial fleet rush reconciled against nozzle totalizers."
    ),
    buildShift(
      `sh-${dateStr}-a`,
      "Afternoon Shift",
      "02:00 PM – 10:00 PM",
      aPetrolQty,
      aPetrolRev,
      aDieselQty,
      aDieselRev,
      aLubeRev,
      "Afternoon & evening peak dispensing with lubricant bay sales verified."
    ),
    buildShift(
      `sh-${dateStr}-n`,
      "Night Shift",
      "10:00 PM – 06:00 AM",
      nPetrolQty,
      nPetrolRev,
      nDieselQty,
      nDieselRev,
      nLubeRev,
      "Highway transport diesel refueling & night dip stock check."
    ),
  ];

  // Employee Activity Report
  const shiftVolMap: Record<ShiftNameType, number> = {
    "Morning Shift": round2(mPetrolQty + mDieselQty),
    "Afternoon Shift": round2(aPetrolQty + aDieselQty),
    "Night Shift": round2(nPetrolQty + nDieselQty),
  };

  const employees: EmployeeActivityItem[] = profile.employees.map((emp, idx) => {
    const shiftCount = profile.employees.filter((e) => e.shift === emp.shift).length || 1;
    const empLitres = round2(
      (shiftVolMap[emp.shift] / shiftCount) * seededFactor(seed, 70 + idx, 0.92, 1.08)
    );
    const shiftStatus = getShiftStatus(emp.shift);

    let attendanceStatus: EmployeeActivityItem["attendanceStatus"] = "Present";
    let dutyStatus: EmployeeActivityItem["dutyStatus"] = "Completed Duty";
    let shiftCompletionStatus: EmployeeActivityItem["shiftCompletionStatus"] = "Verified";

    if (shiftStatus === "Open") {
      attendanceStatus = isFuture ? "Present" : "On Duty";
      dutyStatus = isFuture ? "Off Duty" : "Active on Forecourt";
      shiftCompletionStatus = isFuture ? "Scheduled" : "In Progress";
    } else if (shiftStatus === "Under Verification") {
      attendanceStatus = "Present";
      dutyStatus = "Handover Pending";
      shiftCompletionStatus = "Pending Handover";
    } else if (shiftStatus === "Closed") {
      attendanceStatus = "Present";
      dutyStatus = "Completed Duty";
      shiftCompletionStatus = "Completed";
    } else {
      attendanceStatus = (seed + idx) % 19 === 0 ? "Late" : "Present";
      dutyStatus = "Completed Duty";
      shiftCompletionStatus = "Verified";
    }

    return {
      employeeId: emp.employeeId,
      employeeName: emp.employeeName,
      role: emp.role,
      assignedShift: emp.shift,
      attendanceStatus,
      dutyStatus,
      shiftCompletionStatus,
      nozzlesHandled: emp.nozzles,
      fuelDispensedLitres: empLitres,
    };
  });

  return {
    date: dateStr,
    fuelSales,
    fuelStock,
    lubricantSales,
    totalLubricantQty,
    paymentSummary,
    expenses,
    financialSummary,
    shifts,
    employees,
  };
}

export function compileWorkReport(params: {
  station: FuelStationSummary | null;
  reportType: ReportPeriodType;
  fromDate: string;
  toDate: string;
  managerName?: string;
}): CompiledWorkReport {
  const stationId = params.station?.id || "stn-01";
  const profile = STATION_PROFILES[stationId] || DEFAULT_STATION_PROFILE;
  const dates = enumerateDatesInclusive(params.fromDate, params.toDate);
  const effectiveDates = dates.length > 0 ? dates : [params.fromDate];

  const dayRecords: DailyWorkDayRecord[] = [];
  let prevPetrolClosing: number | undefined;
  let prevDieselClosing: number | undefined;

  for (const d of effectiveDates) {
    const rec = buildDayRecord(d, stationId, prevPetrolClosing, prevDieselClosing);
    dayRecords.push(rec);
    prevPetrolClosing = rec.fuelStock[0].closingStock;
    prevDieselClosing = rec.fuelStock[1].closingStock;
  }

  const periodOption =
    REPORT_PERIOD_OPTIONS.find((o) => o.value === params.reportType) ||
    REPORT_PERIOD_OPTIONS[0];

  const bunkInfo: BunkReportInfo = {
    bunkId: stationId,
    bunkCode: params.station?.code || "STN-HYD-04",
    bunkName: params.station?.name || "Highway Super Fuels",
    companyName: profile.companyName,
    location: params.station?.location || "NH 44, Hyderabad, Telangana",
    managerName: params.managerName || profile.managerName,
    reportType: params.reportType,
    reportTypeLabel: periodOption.label,
    fromDate: effectiveDates[0],
    toDate: effectiveDates[effectiveDates.length - 1],
    totalDays: effectiveDates.length,
  };

  // Daily breakdown rows
  const dailyBreakdown: ConsolidatedDailySummaryRow[] = dayRecords.map((rec) => ({
    date: rec.date,
    petrolQtyLitres: rec.fuelSales.petrolQtyLitres,
    petrolRevenue: rec.fuelSales.petrolRevenue,
    dieselQtyLitres: rec.fuelSales.dieselQtyLitres,
    dieselRevenue: rec.fuelSales.dieselRevenue,
    lubricantQty: rec.totalLubricantQty,
    lubricantRevenue: rec.financialSummary.totalLubricantRevenue,
    dailyExpenses: rec.financialSummary.operatingExpenses,
    dailyRevenue: rec.financialSummary.totalRevenue,
    netSummary: rec.financialSummary.netSummary,
  }));

  // Consolidated Fuel Sales
  const cPetrolQty = round2(
    dayRecords.reduce((s, r) => s + r.fuelSales.petrolQtyLitres, 0)
  );
  const cDieselQty = round2(
    dayRecords.reduce((s, r) => s + r.fuelSales.dieselQtyLitres, 0)
  );
  const cPetrolRev = round2(
    dayRecords.reduce((s, r) => s + r.fuelSales.petrolRevenue, 0)
  );
  const cDieselRev = round2(
    dayRecords.reduce((s, r) => s + r.fuelSales.dieselRevenue, 0)
  );

  const consolidatedFuelSales: FuelSalesSummary = {
    petrolQtyLitres: cPetrolQty,
    dieselQtyLitres: cDieselQty,
    totalFuelQtyLitres: round2(cPetrolQty + cDieselQty),
    petrolRatePerLitre: profile.petrolRate,
    dieselRatePerLitre: profile.dieselRate,
    petrolRevenue: cPetrolRev,
    dieselRevenue: cDieselRev,
    totalFuelRevenue: round2(cPetrolRev + cDieselRev),
  };

  // Consolidated Fuel Stock (Opening from Day 1, Received summed, Sold summed, Closing from Last Day)
  const firstDay = dayRecords[0];
  const lastDay = dayRecords[dayRecords.length - 1];
  const pRecTotal = round2(dayRecords.reduce((s, r) => s + r.fuelStock[0].fuelReceived, 0));
  const dRecTotal = round2(dayRecords.reduce((s, r) => s + r.fuelStock[1].fuelReceived, 0));
  const pOpen = firstDay.fuelStock[0].openingStock;
  const dOpen = firstDay.fuelStock[1].openingStock;
  const pAvail = round2(pOpen + pRecTotal);
  const dAvail = round2(dOpen + dRecTotal);

  const consolidatedFuelStock: FuelStockRow[] = [
    {
      fuelType: "Petrol (MS)",
      openingStock: pOpen,
      fuelReceived: pRecTotal,
      totalAvailableStock: pAvail,
      fuelSold: cPetrolQty,
      closingStock: lastDay.fuelStock[0].closingStock,
    },
    {
      fuelType: "Diesel (HSD)",
      openingStock: dOpen,
      fuelReceived: dRecTotal,
      totalAvailableStock: dAvail,
      fuelSold: cDieselQty,
      closingStock: lastDay.fuelStock[1].closingStock,
    },
    {
      fuelType: "Total Fuel",
      openingStock: round2(pOpen + dOpen),
      fuelReceived: round2(pRecTotal + dRecTotal),
      totalAvailableStock: round2(pAvail + dAvail),
      fuelSold: round2(cPetrolQty + cDieselQty),
      closingStock: lastDay.fuelStock[2].closingStock,
    },
  ];

  // Consolidated Lubricant Sales (aggregate by product id)
  const lubeMap = new Map<string, LubricantSaleReportRow>();
  for (const rec of dayRecords) {
    for (const item of rec.lubricantSales) {
      const existing = lubeMap.get(item.id);
      if (existing) {
        existing.quantitySold += item.quantitySold;
        existing.totalSalesAmount = round2(
          existing.totalSalesAmount + item.totalSalesAmount
        );
      } else {
        lubeMap.set(item.id, { ...item });
      }
    }
  }
  const consolidatedLubricantSales = Array.from(lubeMap.values());
  const totalLubricantQty = consolidatedLubricantSales.reduce(
    (s, l) => s + l.quantitySold,
    0
  );
  const cLubeRev = round2(
    consolidatedLubricantSales.reduce((s, l) => s + l.totalSalesAmount, 0)
  );

  // Consolidated Expenses (aggregate by category)
  const expMap = new Map<string, OperatingExpenseRow>();
  for (const rec of dayRecords) {
    for (const exp of rec.expenses) {
      const existing = expMap.get(exp.category);
      if (existing) {
        existing.amount = round2(existing.amount + exp.amount);
      } else {
        expMap.set(exp.category, {
          ...exp,
          voucherNo:
            dayRecords.length > 1
              ? `${dayRecords.length} Vouchers`
              : exp.voucherNo,
        });
      }
    }
  }
  const consolidatedExpenses = Array.from(expMap.values());
  const cExpensesTotal = round2(
    consolidatedExpenses.reduce((s, e) => s + e.amount, 0)
  );
  const cTotalRev = round2(consolidatedFuelSales.totalFuelRevenue + cLubeRev);
  const cNet = round2(cTotalRev - cExpensesTotal);

  const consolidatedFinancialSummary: FinancialSummaryData = {
    totalFuelRevenue: consolidatedFuelSales.totalFuelRevenue,
    totalLubricantRevenue: cLubeRev,
    totalRevenue: cTotalRev,
    operatingExpenses: cExpensesTotal,
    netSummary: cNet,
    netMarginPercent: cTotalRev > 0 ? round2((cNet / cTotalRev) * 100) : 0,
  };

  // Consolidated Payment Summary
  const payMap = new Map<PaymentCollectionRow["method"], { count: number; amount: number }>();
  for (const rec of dayRecords) {
    for (const p of rec.paymentSummary) {
      const cur = payMap.get(p.method) || { count: 0, amount: 0 };
      cur.count += p.transactionCount;
      cur.amount = round2(cur.amount + p.amount);
      payMap.set(p.method, cur);
    }
  }
  const methods: PaymentCollectionRow["method"][] = [
    "Cash",
    "UPI / QR",
    "Card / POS",
    "Fleet Credit (Khata)",
  ];
  const consolidatedPaymentSummary: PaymentCollectionRow[] = methods.map((m) => {
    const entry = payMap.get(m) || { count: 0, amount: 0 };
    return {
      method: m,
      transactionCount: entry.count,
      amount: entry.amount,
      percentage: cTotalRev > 0 ? round2((entry.amount / cTotalRev) * 100) : 0,
    };
  });

  // Consolidated Shift-Wise Summary (Morning, Afternoon, Night across the period)
  const shiftMap = new Map<ShiftNameType, ShiftReportItem>();
  for (const rec of dayRecords) {
    for (const sh of rec.shifts) {
      const cur = shiftMap.get(sh.shiftName);
      if (cur) {
        cur.petrolQtyLitres = round2(cur.petrolQtyLitres + sh.petrolQtyLitres);
        cur.petrolRevenue = round2(cur.petrolRevenue + sh.petrolRevenue);
        cur.dieselQtyLitres = round2(cur.dieselQtyLitres + sh.dieselQtyLitres);
        cur.dieselRevenue = round2(cur.dieselRevenue + sh.dieselRevenue);
        cur.lubricantRevenue = round2(cur.lubricantRevenue + sh.lubricantRevenue);
        cur.totalShiftRevenue = round2(cur.totalShiftRevenue + sh.totalShiftRevenue);
        cur.cashCollected = round2(cur.cashCollected + sh.cashCollected);
        cur.digitalCollected = round2(cur.digitalCollected + sh.digitalCollected);
        cur.creditSales = round2(cur.creditSales + sh.creditSales);
        cur.closingStatus = sh.closingStatus;
      } else {
        shiftMap.set(sh.shiftName, { ...sh });
      }
    }
  }
  const shiftSummary = Array.from(shiftMap.values());

  // Consolidated Employee Activity (use last day's status + summed fuel dispensed over period)
  const empMap = new Map<string, EmployeeActivityItem>();
  for (const rec of dayRecords) {
    for (const emp of rec.employees) {
      const cur = empMap.get(emp.employeeId);
      if (cur) {
        cur.fuelDispensedLitres = round2(
          cur.fuelDispensedLitres + emp.fuelDispensedLitres
        );
        cur.attendanceStatus = emp.attendanceStatus;
        cur.dutyStatus = emp.dutyStatus;
        cur.shiftCompletionStatus = emp.shiftCompletionStatus;
      } else {
        empMap.set(emp.employeeId, { ...emp });
      }
    }
  }
  const employeeActivity = Array.from(empMap.values());

  return {
    bunkInfo,
    isMultiDay: effectiveDates.length > 1,
    dailyBreakdown,
    consolidatedFuelSales,
    consolidatedFuelStock,
    consolidatedLubricantSales,
    totalLubricantQty,
    consolidatedPaymentSummary,
    consolidatedExpenses,
    consolidatedFinancialSummary,
    shiftSummary,
    employeeActivity,
    dayRecords,
  };
}
