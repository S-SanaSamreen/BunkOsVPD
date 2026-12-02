import { CompiledWorkReport } from "@/types/daily-work-reports";
import { formatDisplayDate } from "./dailyWorkReportService";

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtINR(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function fmtLitres(val: number): string {
  return `${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)} L`;
}

function fmtNum(val: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(val);
}

export function printWorkReportDocument(
  report: CompiledWorkReport,
  reportId?: string,
  generatedBy?: string
): void {
  const { bunkInfo } = report;
  const fs = report.consolidatedFuelSales;
  const fin = report.consolidatedFinancialSummary;

  const dailyBreakdownHtml =
    report.isMultiDay && report.dailyBreakdown.length > 0
      ? `
      <div class="section">
        <h2>9. Date-Wise Daily Breakdown (${bunkInfo.totalDays} Calendar Days)</h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th class="num">Petrol (L)</th>
              <th class="num">Petrol Rev</th>
              <th class="num">Diesel (L)</th>
              <th class="num">Diesel Rev</th>
              <th class="num">Lube Sales</th>
              <th class="num">Expenses</th>
              <th class="num">Daily Revenue</th>
              <th class="num">Net Summary</th>
            </tr>
          </thead>
          <tbody>
            ${report.dailyBreakdown
              .map(
                (d) => `
              <tr>
                <td>${escHtml(formatDisplayDate(d.date))}</td>
                <td class="num">${fmtNum(d.petrolQtyLitres)}</td>
                <td class="num">${fmtINR(d.petrolRevenue)}</td>
                <td class="num">${fmtNum(d.dieselQtyLitres)}</td>
                <td class="num">${fmtINR(d.dieselRevenue)}</td>
                <td class="num">${fmtINR(d.lubricantRevenue)}</td>
                <td class="num">${fmtINR(d.dailyExpenses)}</td>
                <td class="num">${fmtINR(d.dailyRevenue)}</td>
                <td class="num"><strong>${fmtINR(d.netSummary)}</strong></td>
              </tr>`
              )
              .join("")}
          </tbody>
          <tfoot>
            <tr>
              <td>Consolidated (${bunkInfo.totalDays}d)</td>
              <td class="num">${fmtNum(fs.petrolQtyLitres)}</td>
              <td class="num">${fmtINR(fs.petrolRevenue)}</td>
              <td class="num">${fmtNum(fs.dieselQtyLitres)}</td>
              <td class="num">${fmtINR(fs.dieselRevenue)}</td>
              <td class="num">${fmtINR(fin.totalLubricantRevenue)}</td>
              <td class="num">${fmtINR(fin.operatingExpenses)}</td>
              <td class="num">${fmtINR(fin.totalRevenue)}</td>
              <td class="num">${fmtINR(fin.netSummary)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `
      : "";

  const html = `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>BunkOS Report - ${escHtml(bunkInfo.bunkCode)} (${escHtml(bunkInfo.fromDate)} to ${escHtml(bunkInfo.toDate)})</title>
    <style>
      @page { size: A4; margin: 12mm; }
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #0f172a;
        font-size: 11px;
        line-height: 1.4;
        margin: 0;
        padding: 0;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 2px solid #0f3b5f;
        padding-bottom: 10px;
        margin-bottom: 14px;
      }
      .brand { display: flex; align-items: center; gap: 10px; }
      .logo {
        width: 34px; height: 34px; border-radius: 6px;
        background: #0f3b5f; color: #fff;
        display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: 14px;
      }
      .brand-title { font-size: 16px; font-weight: 800; color: #0f172a; }
      .brand-sub { font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; }
      .report-title { text-align: right; }
      .report-title h1 { margin: 0; font-size: 14px; color: #0f3b5f; letter-spacing: 0.02em; }
      .report-title p { margin: 2px 0 0; font-size: 10px; color: #475569; }
      .meta-grid {
        width: 100%; border-collapse: collapse; margin-bottom: 14px;
      }
      .meta-grid td {
        border: 1px solid #cbd5e1; padding: 5px 8px; font-size: 10px;
      }
      .meta-grid td.lbl {
        background: #f8fafc; font-weight: 700; color: #334155; width: 17%;
      }
      .section { margin-bottom: 14px; page-break-inside: avoid; }
      h2 {
        font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;
        background: #f1f5f9; color: #0f3b5f; border-left: 3px solid #0f3b5f;
        padding: 5px 8px; margin: 0 0 6px;
      }
      table { width: 100%; border-collapse: collapse; }
      th, td {
        border: 1px solid #e2e8f0; padding: 5px 7px; text-align: left; font-size: 10px;
      }
      th { background: #0f3b5f; color: #fff; font-weight: 600; }
      tfoot td { background: #f1f5f9; font-weight: 700; }
      .num { text-align: right; font-variant-numeric: tabular-nums; }
      .net-row td { background: #ecfdf5; color: #065f46; font-weight: 700; }
      .footer {
        margin-top: 16px; border-top: 1px solid #cbd5e1; padding-top: 6px;
        font-size: 9px; color: #64748b; display: flex; justify-content: space-between;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="brand">
        <div class="logo">B</div>
        <div>
          <div class="brand-title">BunkOS</div>
          <div class="brand-sub">Station Operations & Petroleum ERP</div>
        </div>
      </div>
      <div class="report-title">
        <h1>DAILY WORK &amp; OPERATIONS REPORT</h1>
        <p>${escHtml(bunkInfo.reportTypeLabel)} • ${escHtml(formatDisplayDate(bunkInfo.fromDate))} to ${escHtml(formatDisplayDate(bunkInfo.toDate))} (${bunkInfo.totalDays} ${bunkInfo.totalDays === 1 ? "Day" : "Days"})</p>
        ${reportId ? `<p>Report ID: ${escHtml(reportId)}</p>` : ""}
      </div>
    </div>

    <table class="meta-grid">
      <tr>
        <td class="lbl">Company Name</td><td>${escHtml(bunkInfo.companyName)}</td>
        <td class="lbl">Report Type</td><td>${escHtml(bunkInfo.reportTypeLabel)}</td>
      </tr>
      <tr>
        <td class="lbl">Bunk Name &amp; ID</td><td>${escHtml(bunkInfo.bunkName)} (${escHtml(bunkInfo.bunkCode)})</td>
        <td class="lbl">From Date</td><td>${escHtml(formatDisplayDate(bunkInfo.fromDate))}</td>
      </tr>
      <tr>
        <td class="lbl">Location</td><td>${escHtml(bunkInfo.location)}</td>
        <td class="lbl">To Date</td><td>${escHtml(formatDisplayDate(bunkInfo.toDate))} (${bunkInfo.totalDays} ${bunkInfo.totalDays === 1 ? "Day" : "Days"})</td>
      </tr>
      <tr>
        <td class="lbl">Bunk Manager</td><td>${escHtml(generatedBy || bunkInfo.managerName)}</td>
        <td class="lbl">Printed At</td><td>${escHtml(new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))}</td>
      </tr>
    </table>

    <div class="section">
      <h2>1. Fuel Sales Summary</h2>
      <table>
        <thead><tr><th>Fuel Product</th><th class="num">Quantity Sold</th><th class="num">Avg Rate / L</th><th class="num">Sales Revenue</th></tr></thead>
        <tbody>
          <tr><td>Petrol (MS)</td><td class="num">${fmtLitres(fs.petrolQtyLitres)}</td><td class="num">${fmtINR(fs.petrolRatePerLitre)}</td><td class="num">${fmtINR(fs.petrolRevenue)}</td></tr>
          <tr><td>Diesel (HSD)</td><td class="num">${fmtLitres(fs.dieselQtyLitres)}</td><td class="num">${fmtINR(fs.dieselRatePerLitre)}</td><td class="num">${fmtINR(fs.dieselRevenue)}</td></tr>
        </tbody>
        <tfoot><tr><td>Total Fuel Sales</td><td class="num">${fmtLitres(fs.totalFuelQtyLitres)}</td><td class="num">-</td><td class="num">${fmtINR(fs.totalFuelRevenue)}</td></tr></tfoot>
      </table>
    </div>

    <div class="section">
      <h2>2. Fuel Stock Reconciliation</h2>
      <table>
        <thead><tr><th>Fuel Type</th><th class="num">Opening Stock</th><th class="num">Fuel Received</th><th class="num">Total Available</th><th class="num">Fuel Sold</th><th class="num">Closing Stock</th></tr></thead>
        <tbody>
          ${report.consolidatedFuelStock
            .slice(0, 2)
            .map(
              (r) =>
                `<tr><td>${escHtml(r.fuelType)}</td><td class="num">${fmtLitres(r.openingStock)}</td><td class="num">${fmtLitres(r.fuelReceived)}</td><td class="num">${fmtLitres(r.totalAvailableStock)}</td><td class="num">${fmtLitres(r.fuelSold)}</td><td class="num">${fmtLitres(r.closingStock)}</td></tr>`
            )
            .join("")}
        </tbody>
        <tfoot>
          ${report.consolidatedFuelStock
            .slice(2)
            .map(
              (r) =>
                `<tr><td>${escHtml(r.fuelType)}</td><td class="num">${fmtLitres(r.openingStock)}</td><td class="num">${fmtLitres(r.fuelReceived)}</td><td class="num">${fmtLitres(r.totalAvailableStock)}</td><td class="num">${fmtLitres(r.fuelSold)}</td><td class="num">${fmtLitres(r.closingStock)}</td></tr>`
            )
            .join("")}
        </tfoot>
      </table>
    </div>

    <div class="section">
      <h2>3. Lubricant Sales Details</h2>
      <table>
        <thead><tr><th>Product Name</th><th>Brand</th><th>Pack</th><th class="num">Qty Sold</th><th class="num">Selling Price</th><th class="num">Total Amount</th></tr></thead>
        <tbody>
          ${report.consolidatedLubricantSales
            .map(
              (l) =>
                `<tr><td>${escHtml(l.productName)}</td><td>${escHtml(l.brand)}</td><td>${escHtml(l.packSize)}</td><td class="num">${fmtNum(l.quantitySold)}</td><td class="num">${fmtINR(l.sellingPrice)}</td><td class="num">${fmtINR(l.totalSalesAmount)}</td></tr>`
            )
            .join("")}
        </tbody>
        <tfoot><tr><td colspan="3">Total Lubricant Sales</td><td class="num">${fmtNum(report.totalLubricantQty)}</td><td class="num">-</td><td class="num">${fmtINR(fin.totalLubricantRevenue)}</td></tr></tfoot>
      </table>
    </div>

    <div class="section">
      <h2>4. Shift-Wise Operations Activity</h2>
      <table>
        <thead><tr><th>Shift</th><th>Timings</th><th>Assigned Employees</th><th class="num">Petrol (L)</th><th class="num">Diesel (L)</th><th class="num">Shift Revenue</th><th>Status</th></tr></thead>
        <tbody>
          ${report.shiftSummary
            .map(
              (sh) =>
                `<tr><td>${escHtml(sh.shiftName)}</td><td>${escHtml(sh.timings)}</td><td>${escHtml(sh.assignedEmployees.join(", "))}</td><td class="num">${fmtNum(sh.petrolQtyLitres)}</td><td class="num">${fmtNum(sh.dieselQtyLitres)}</td><td class="num">${fmtINR(sh.totalShiftRevenue)}</td><td>${escHtml(sh.closingStatus)}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2>5. Employee Activity Report</h2>
      <table>
        <thead><tr><th>Emp ID</th><th>Employee Name</th><th>Assigned Shift</th><th>Attendance</th><th>Duty Status</th><th>Shift Completion</th><th class="num">Volume (L)</th></tr></thead>
        <tbody>
          ${report.employeeActivity
            .map(
              (emp) =>
                `<tr><td>${escHtml(emp.employeeId)}</td><td>${escHtml(emp.employeeName)}</td><td>${escHtml(emp.assignedShift)}</td><td>${escHtml(emp.attendanceStatus)}</td><td>${escHtml(emp.dutyStatus)}</td><td>${escHtml(emp.shiftCompletionStatus)}</td><td class="num">${fmtNum(emp.fuelDispensedLitres)}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2>6. Payment Collection Summary</h2>
      <table>
        <thead><tr><th>Payment Mode</th><th class="num">Transactions</th><th class="num">Share</th><th class="num">Amount Collected</th></tr></thead>
        <tbody>
          ${report.consolidatedPaymentSummary
            .map(
              (p) =>
                `<tr><td>${escHtml(p.method)}</td><td class="num">${fmtNum(p.transactionCount)}</td><td class="num">${p.percentage.toFixed(1)}%</td><td class="num">${fmtINR(p.amount)}</td></tr>`
            )
            .join("")}
        </tbody>
        <tfoot><tr><td>Total Collection</td><td class="num">${fmtNum(report.consolidatedPaymentSummary.reduce((s, p) => s + p.transactionCount, 0))}</td><td class="num">100.0%</td><td class="num">${fmtINR(fin.totalRevenue)}</td></tr></tfoot>
      </table>
    </div>

    <div class="section">
      <h2>7. Operating Expenses</h2>
      <table>
        <thead><tr><th>Category</th><th>Description</th><th>Voucher Ref</th><th class="num">Amount</th></tr></thead>
        <tbody>
          ${report.consolidatedExpenses
            .map(
              (e) =>
                `<tr><td>${escHtml(e.category)}</td><td>${escHtml(e.description)}</td><td>${escHtml(e.voucherNo)}</td><td class="num">${fmtINR(e.amount)}</td></tr>`
            )
            .join("")}
        </tbody>
        <tfoot><tr><td colspan="3">Total Operating Expenses</td><td class="num">${fmtINR(fin.operatingExpenses)}</td></tr></tfoot>
      </table>
    </div>

    <div class="section">
      <h2>8. Final Financial Summary</h2>
      <table>
        <thead><tr><th>Financial Summary Item</th><th class="num">Amount</th></tr></thead>
        <tbody>
          <tr><td>Total Fuel Revenue (Petrol + Diesel)</td><td class="num">${fmtINR(fin.totalFuelRevenue)}</td></tr>
          <tr><td>Total Lubricant Revenue</td><td class="num">${fmtINR(fin.totalLubricantRevenue)}</td></tr>
          <tr><td><strong>Total Gross Revenue</strong></td><td class="num"><strong>${fmtINR(fin.totalRevenue)}</strong></td></tr>
          <tr><td>Less: Operating Expenses</td><td class="num">${fmtINR(fin.operatingExpenses)}</td></tr>
        </tbody>
        <tfoot><tr class="net-row"><td>Net Summary (Net Margin ${fin.netMarginPercent.toFixed(2)}%)</td><td class="num">${fmtINR(fin.netSummary)}</td></tr></tfoot>
      </table>
    </div>

    ${dailyBreakdownHtml}

    <div class="footer">
      <span>BunkOS ERP • ${escHtml(bunkInfo.bunkName)} (${escHtml(bunkInfo.bunkCode)})</span>
      <span>Demonstration Mock Data • Printed by ${escHtml(generatedBy || bunkInfo.managerName)}</span>
    </div>
  </body>
  </html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }
  }, 250);
}
