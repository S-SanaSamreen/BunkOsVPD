import {
  EmployeeActivityItem,
  LubricantSaleReportRow,
  ReportPeriodOption,
  ShiftNameType,
} from "@/types/daily-work-reports";

export const REPORT_PERIOD_OPTIONS: ReportPeriodOption[] = [
  {
    value: "ONE_DAY",
    label: "One-Day Report",
    shortLabel: "1-Day",
    description: "Detailed operational breakdown for a single reporting date.",
    defaultDays: 1,
  },
  {
    value: "THREE_DAY",
    label: "3-Day Report",
    shortLabel: "3-Day",
    description: "Three-calendar-day operational & reconciliation summary.",
    defaultDays: 3,
  },
  {
    value: "SEVEN_DAY",
    label: "7-Day Report",
    shortLabel: "7-Day",
    description: "Weekly seven-calendar-day performance & stock report.",
    defaultDays: 7,
  },
  {
    value: "FIFTEEN_DAY",
    label: "15-Day Report",
    shortLabel: "15-Day",
    description: "Fortnightly fifteen-calendar-day audit & revenue dossier.",
    defaultDays: 15,
  },
  {
    value: "MONTHLY",
    label: "Monthly Report",
    shortLabel: "Monthly",
    description: "Full calendar month report (28, 29, 30, or 31 days).",
  },
  {
    value: "CUSTOM",
    label: "Custom Date Range Report",
    shortLabel: "Custom",
    description: "Unrestricted From Date and To Date range selection.",
  },
];

export interface StationOperationalProfile {
  stationId: string;
  companyName: string;
  petrolRate: number;
  dieselRate: number;
  basePetrolLitres: number;
  baseDieselLitres: number;
  petrolTankCapacity: number;
  dieselTankCapacity: number;
  managerName: string;
  employees: Array<{
    employeeId: string;
    employeeName: string;
    role: string;
    shift: ShiftNameType;
    nozzles: string;
  }>;
}

export const STATION_PROFILES: Record<string, StationOperationalProfile> = {
  "stn-01": {
    stationId: "stn-01",
    companyName: "Highway Fuels India Pvt. Ltd.",
    petrolRate: 107.41,
    dieselRate: 95.65,
    basePetrolLitres: 5850,
    baseDieselLitres: 9240,
    petrolTankCapacity: 40000,
    dieselTankCapacity: 60000,
    managerName: "Rajesh Kumar",
    employees: [
      { employeeId: "EMP-101", employeeName: "Ramesh Kannan", role: "Senior Pump Operator", shift: "Morning Shift", nozzles: "MPD-1 (N1, N2)" },
      { employeeId: "EMP-102", employeeName: "Suresh Verma", role: "Pump Operator", shift: "Morning Shift", nozzles: "MPD-2 (N3, N4)" },
      { employeeId: "EMP-103", employeeName: "Deepak Yadav", role: "Forecourt Attendant", shift: "Afternoon Shift", nozzles: "MPD-3 (N5, N6)" },
      { employeeId: "EMP-104", employeeName: "Arjun Reddy", role: "Pump Operator", shift: "Afternoon Shift", nozzles: "MPD-4 (N7, N8)" },
      { employeeId: "EMP-105", employeeName: "Mahesh Babu", role: "Night Duty Operator", shift: "Night Shift", nozzles: "MPD-1 & MPD-2" },
      { employeeId: "EMP-106", employeeName: "Vikram Singh", role: "Night Security & Fuel", shift: "Night Shift", nozzles: "HSD High-Flow N9" },
    ],
  },
  "stn-02": {
    stationId: "stn-02",
    companyName: "Highway Fuels India Pvt. Ltd.",
    petrolRate: 102.86,
    dieselRate: 88.94,
    basePetrolLitres: 4920,
    baseDieselLitres: 5480,
    petrolTankCapacity: 30000,
    dieselTankCapacity: 40000,
    managerName: "Ananya Deshmukh",
    employees: [
      { employeeId: "EMP-201", employeeName: "Kavita Patel", role: "Senior Pump Operator", shift: "Morning Shift", nozzles: "MPD-1 (N1, N2)" },
      { employeeId: "EMP-202", employeeName: "Nikhil Gowda", role: "Pump Operator", shift: "Morning Shift", nozzles: "MPD-2 (N3, N4)" },
      { employeeId: "EMP-203", employeeName: "Prashant Hegde", role: "Pump Operator", shift: "Afternoon Shift", nozzles: "MPD-1 (N1, N2)" },
      { employeeId: "EMP-204", employeeName: "Santhosh Nair", role: "Lube & Forecourt Exec", shift: "Afternoon Shift", nozzles: "MPD-3 (N5, N6)" },
      { employeeId: "EMP-205", employeeName: "Imran Pasha", role: "Night Duty Operator", shift: "Night Shift", nozzles: "MPD-1 & MPD-2" },
    ],
  },
  "stn-03": {
    stationId: "stn-03",
    companyName: "Highway Fuels India Pvt. Ltd.",
    petrolRate: 104.22,
    dieselRate: 90.76,
    basePetrolLitres: 7150,
    baseDieselLitres: 11850,
    petrolTankCapacity: 50000,
    dieselTankCapacity: 80000,
    managerName: "Ananya Deshmukh",
    employees: [
      { employeeId: "EMP-301", employeeName: "Mohammed Tariq", role: "Senior Pump Operator", shift: "Morning Shift", nozzles: "MPD-1 & MPD-2" },
      { employeeId: "EMP-302", employeeName: "Rohit Kulkarni", role: "Pump Operator", shift: "Morning Shift", nozzles: "MPD-3 & MPD-4" },
      { employeeId: "EMP-303", employeeName: "Sachin Jadhav", role: "Pump Operator", shift: "Afternoon Shift", nozzles: "MPD-1 & MPD-3" },
      { employeeId: "EMP-304", employeeName: "Ganesh More", role: "Fleet Card Operator", shift: "Afternoon Shift", nozzles: "HSD Bay 5 & 6" },
      { employeeId: "EMP-305", employeeName: "Harish Shinde", role: "Night Duty Operator", shift: "Night Shift", nozzles: "HSD High-Flow Bay" },
      { employeeId: "EMP-306", employeeName: "Amol Pawar", role: "Night Pump Operator", shift: "Night Shift", nozzles: "MPD-1 (N1, N2)" },
    ],
  },
  "stn-04": {
    stationId: "stn-04",
    companyName: "Highway Fuels India Pvt. Ltd.",
    petrolRate: 100.85,
    dieselRate: 92.44,
    basePetrolLitres: 4480,
    baseDieselLitres: 5120,
    petrolTankCapacity: 30000,
    dieselTankCapacity: 35000,
    managerName: "Murugan Sundaram",
    employees: [
      { employeeId: "EMP-401", employeeName: "Karthik Balan", role: "Senior Pump Operator", shift: "Morning Shift", nozzles: "MPD-1 (N1, N2)" },
      { employeeId: "EMP-402", employeeName: "Senthil Nathan", role: "Pump Operator", shift: "Morning Shift", nozzles: "MPD-2 (N3, N4)" },
      { employeeId: "EMP-403", employeeName: "Vignesh Kumar", role: "Pump Operator", shift: "Afternoon Shift", nozzles: "MPD-1 & MPD-2" },
      { employeeId: "EMP-404", employeeName: "Aravind Raj", role: "Night Duty Operator", shift: "Night Shift", nozzles: "MPD-1 (N1, N2)" },
    ],
  },
};

export const DEFAULT_STATION_PROFILE: StationOperationalProfile = STATION_PROFILES["stn-01"];

export interface LubricantCatalogItem {
  id: string;
  productName: string;
  brand: string;
  packSize: string;
  sellingPrice: number;
  baseDailyQty: number;
}

export const REPORT_LUBRICANT_CATALOG: LubricantCatalogItem[] = [
  {
    id: "lub-01",
    productName: "Activ 4T 20W-40 Engine Oil",
    brand: "Castrol",
    packSize: "900 ml",
    sellingPrice: 385,
    baseDailyQty: 14,
  },
  {
    id: "lub-02",
    productName: "Servo Futura G+ 15W-40",
    brand: "IndianOil Servo",
    packSize: "1 L",
    sellingPrice: 440,
    baseDailyQty: 10,
  },
  {
    id: "lub-03",
    productName: "Delvac MX 15W-40 Heavy Duty",
    brand: "Mobil",
    packSize: "5 L",
    sellingPrice: 2150,
    baseDailyQty: 4,
  },
  {
    id: "lub-04",
    productName: "Helix HX7 5W-30 Synthetic",
    brand: "Shell",
    packSize: "4 L",
    sellingPrice: 2480,
    baseDailyQty: 2,
  },
  {
    id: "lub-05",
    productName: "AdBlue DEF Diesel Exhaust Fluid",
    brand: "Gulf",
    packSize: "10 L",
    sellingPrice: 680,
    baseDailyQty: 6,
  },
  {
    id: "lub-06",
    productName: "Koolgard Premix Radiator Coolant",
    brand: "MAK",
    packSize: "1 L",
    sellingPrice: 295,
    baseDailyQty: 5,
  },
];

export const EXPENSE_TEMPLATES: Array<{
  id: string;
  category: string;
  description: string;
  baseAmount: number;
}> = [
  {
    id: "exp-01",
    category: "Power & DG Backup",
    description: "EB daily meter accrual & diesel generator run-hour cost",
    baseAmount: 2450,
  },
  {
    id: "exp-02",
    category: "Staff Shift Allowances",
    description: "Forecourt operator meal & night-shift allowances",
    baseAmount: 1850,
  },
  {
    id: "exp-03",
    category: "Maintenance & Consumables",
    description: "Thermal paper rolls, nozzle filters & forecourt cleaning",
    baseAmount: 1120,
  },
  {
    id: "exp-04",
    category: "POS & Banking Charges",
    description: "Card MDR settlement & cash-in-transit pickup fee",
    baseAmount: 980,
  },
  {
    id: "exp-05",
    category: "Security & Housekeeping",
    description: "Shift yard security & restroom sanitation supplies",
    baseAmount: 1350,
  },
];

export type MockLubricantBuilder = (
  seed: number,
  stationMultiplier: number
) => LubricantSaleReportRow[];

export type MockEmployeeBuilder = (
  profile: StationOperationalProfile,
  dateStr: string,
  seed: number,
  shiftVolumes: Record<ShiftNameType, number>
) => EmployeeActivityItem[];
