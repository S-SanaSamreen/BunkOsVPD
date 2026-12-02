export type ReportPeriodType =
  | "ONE_DAY"
  | "THREE_DAY"
  | "SEVEN_DAY"
  | "FIFTEEN_DAY"
  | "MONTHLY"
  | "CUSTOM";

export interface ReportPeriodOption {
  value: ReportPeriodType;
  label: string;
  shortLabel: string;
  description: string;
  defaultDays?: number;
}

export type ShiftNameType = "Morning Shift" | "Afternoon Shift" | "Night Shift";

export type ShiftClosingStatus =
  | "Closed"
  | "Verified"
  | "Under Verification"
  | "Open";

export type AttendanceStatus =
  | "Present"
  | "On Duty"
  | "Late"
  | "Half Day"
  | "Leave";

export type DutyStatus =
  | "Active on Forecourt"
  | "Completed Duty"
  | "Handover Pending"
  | "Off Duty";

export type ShiftCompletionStatus =
  | "Completed"
  | "Verified"
  | "In Progress"
  | "Pending Handover"
  | "Scheduled";

export interface BunkReportInfo {
  bunkId: string;
  bunkCode: string;
  bunkName: string;
  companyName: string;
  location: string;
  managerName: string;
  reportType: ReportPeriodType;
  reportTypeLabel: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  totalDays: number;
}

export interface FuelSalesSummary {
  petrolQtyLitres: number;
  dieselQtyLitres: number;
  totalFuelQtyLitres: number;
  petrolRatePerLitre: number;
  dieselRatePerLitre: number;
  petrolRevenue: number;
  dieselRevenue: number;
  totalFuelRevenue: number;
}

export interface FuelStockRow {
  fuelType: "Petrol (MS)" | "Diesel (HSD)" | "Total Fuel";
  openingStock: number;
  fuelReceived: number;
  totalAvailableStock: number;
  fuelSold: number;
  closingStock: number;
}

export interface LubricantSaleReportRow {
  id: string;
  productName: string;
  brand: string;
  packSize: string;
  quantitySold: number;
  sellingPrice: number;
  totalSalesAmount: number;
}

export interface PaymentCollectionRow {
  method: "Cash" | "UPI / QR" | "Card / POS" | "Fleet Credit (Khata)";
  transactionCount: number;
  amount: number;
  percentage: number;
}

export interface OperatingExpenseRow {
  id: string;
  category: string;
  description: string;
  voucherNo: string;
  amount: number;
}

export interface FinancialSummaryData {
  totalFuelRevenue: number;
  totalLubricantRevenue: number;
  totalRevenue: number;
  operatingExpenses: number;
  netSummary: number;
  netMarginPercent: number;
}

export interface ShiftReportItem {
  id: string;
  shiftName: ShiftNameType;
  timings: string;
  assignedEmployees: string[];
  petrolQtyLitres: number;
  petrolRevenue: number;
  dieselQtyLitres: number;
  dieselRevenue: number;
  lubricantRevenue: number;
  totalShiftRevenue: number;
  closingStatus: ShiftClosingStatus;
  cashCollected: number;
  digitalCollected: number;
  creditSales: number;
  notes: string;
}

export interface EmployeeActivityItem {
  employeeId: string;
  employeeName: string;
  role: string;
  assignedShift: ShiftNameType;
  attendanceStatus: AttendanceStatus;
  dutyStatus: DutyStatus;
  shiftCompletionStatus: ShiftCompletionStatus;
  nozzlesHandled: string;
  fuelDispensedLitres: number;
}

export interface DailyWorkDayRecord {
  date: string; // YYYY-MM-DD
  fuelSales: FuelSalesSummary;
  fuelStock: FuelStockRow[];
  lubricantSales: LubricantSaleReportRow[];
  totalLubricantQty: number;
  paymentSummary: PaymentCollectionRow[];
  expenses: OperatingExpenseRow[];
  financialSummary: FinancialSummaryData;
  shifts: ShiftReportItem[];
  employees: EmployeeActivityItem[];
}

export interface ConsolidatedDailySummaryRow {
  date: string;
  petrolQtyLitres: number;
  petrolRevenue: number;
  dieselQtyLitres: number;
  dieselRevenue: number;
  lubricantQty: number;
  lubricantRevenue: number;
  dailyExpenses: number;
  dailyRevenue: number;
  netSummary: number;
}

export interface CompiledWorkReport {
  bunkInfo: BunkReportInfo;
  isMultiDay: boolean;
  dailyBreakdown: ConsolidatedDailySummaryRow[];
  consolidatedFuelSales: FuelSalesSummary;
  consolidatedFuelStock: FuelStockRow[];
  consolidatedLubricantSales: LubricantSaleReportRow[];
  totalLubricantQty: number;
  consolidatedPaymentSummary: PaymentCollectionRow[];
  consolidatedExpenses: OperatingExpenseRow[];
  consolidatedFinancialSummary: FinancialSummaryData;
  shiftSummary: ShiftReportItem[];
  employeeActivity: EmployeeActivityItem[];
  dayRecords: DailyWorkDayRecord[];
}

export interface GeneratedReportHistoryItem {
  reportId: string;
  reportType: ReportPeriodType;
  reportTypeLabel: string;
  fromDate: string;
  toDate: string;
  totalDays: number;
  bunkId: string;
  bunkCode: string;
  bunkName: string;
  generatedDate: string; // ISO string
  generatedBy: string;
  totalRevenue: number;
  netSummary: number;
  compiledReport: CompiledWorkReport;
  pdfBlobUrl: string;
}
