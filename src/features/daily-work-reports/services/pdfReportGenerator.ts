import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { CompiledWorkReport } from "@/types/daily-work-reports";
import { formatDisplayDate } from "./dailyWorkReportService";

function fmtINR(amount: number): string {
  return `Rs. ${new Intl.NumberFormat("en-IN", {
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

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

function drawBunkOSLogo(doc: jsPDF, x: number, y: number) {
  // Primary Petrol Navy badge
  doc.setFillColor(15, 59, 95); // #0F3B5F matching BunkOS --primary
  doc.roundedRect(x, y, 11, 11, 2, 2, "F");

  // Stylized fuel dispenser / drop emblem in white & amber
  doc.setFillColor(255, 255, 255);
  doc.rect(x + 3, y + 2.6, 3.8, 5.8, "F");
  doc.setFillColor(15, 59, 95);
  doc.rect(x + 3.7, y + 3.3, 2.4, 1.8, "F");
  // Hose / accent bar
  doc.setFillColor(245, 158, 11);
  doc.rect(x + 7.2, y + 3.2, 1.2, 4.6, "F");
}

function ensureSpace(doc: JsPdfWithAutoTable, neededHeight: number, startY: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (startY + neededHeight > pageHeight - 18) {
    doc.addPage();
    return 18;
  }
  return startY;
}

function addSectionHeading(doc: JsPdfWithAutoTable, title: string, y: number): number {
  const safeY = ensureSpace(doc, 18, y);
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, safeY, 182, 7, 1, 1, "F");
  doc.setDrawColor(15, 59, 95);
  doc.setLineWidth(0.8);
  doc.line(14, safeY, 14, safeY + 7);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 59, 95);
  doc.text(title.toUpperCase(), 17.5, safeY + 4.8);
  return safeY + 9.5;
}

export function buildWorkReportPdfDocument(
  report: CompiledWorkReport,
  reportId?: string,
  generatedBy?: string
): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  }) as JsPdfWithAutoTable;

  const { bunkInfo } = report;
  const pageWidth = doc.internal.pageSize.getWidth();

  // ==========================================
  // 1. HEADER: BunkOS LOGO & REPORT TITLE
  // ==========================================
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageWidth, 34, "F");
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(0, 34, pageWidth, 34);

  drawBunkOSLogo(doc, 14, 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text("BunkOS", 27.5, 15.2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("STATION OPERATIONS & PETROLEUM ERP", 27.5, 19.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 59, 95);
  doc.text("DAILY WORK & OPERATIONS REPORT", pageWidth - 14, 14.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `${bunkInfo.reportTypeLabel}  |  ${formatDisplayDate(bunkInfo.fromDate)} to ${formatDisplayDate(bunkInfo.toDate)} (${bunkInfo.totalDays} ${bunkInfo.totalDays === 1 ? "Day" : "Days"})`,
    pageWidth - 14,
    20,
    { align: "right" }
  );
  if (reportId) {
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Report ID: ${reportId}`, pageWidth - 14, 25.2, { align: "right" });
  }

  // ==========================================
  // 2, 3, 4. COMPANY, BUNK & PERIOD INFO
  // ==========================================
  let y = 39;
  autoTable(doc, {
    startY: y,
    theme: "grid",
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59], lineColor: [226, 232, 240] },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    body: [
      [
        { content: "Company Name", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        bunkInfo.companyName,
        { content: "Report Type", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        bunkInfo.reportTypeLabel,
      ],
      [
        { content: "Bunk Name & ID", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        `${bunkInfo.bunkName} (${bunkInfo.bunkCode})`,
        { content: "From Date", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        formatDisplayDate(bunkInfo.fromDate),
      ],
      [
        { content: "Location", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        bunkInfo.location,
        { content: "To Date", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        `${formatDisplayDate(bunkInfo.toDate)} (${bunkInfo.totalDays} ${bunkInfo.totalDays === 1 ? "Day" : "Days"})`,
      ],
      [
        { content: "Bunk Manager", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        generatedBy || bunkInfo.managerName,
        { content: "Generated At", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
        new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
      ],
    ],
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 5. FUEL SALES SUMMARY
  // ==========================================
  y = addSectionHeading(doc, "1. Fuel Sales Summary", y);
  const fs = report.consolidatedFuelSales;
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.3 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Fuel Product", "Quantity Sold", "Avg Rate / Litre", "Sales Revenue"]],
    body: [
      ["Petrol (MS)", fmtLitres(fs.petrolQtyLitres), fmtINR(fs.petrolRatePerLitre), fmtINR(fs.petrolRevenue)],
      ["Diesel (HSD)", fmtLitres(fs.dieselQtyLitres), fmtINR(fs.dieselRatePerLitre), fmtINR(fs.dieselRevenue)],
    ],
    foot: [
      [
        "Total Fuel Sales",
        fmtLitres(fs.totalFuelQtyLitres),
        "-",
        fmtINR(fs.totalFuelRevenue),
      ],
    ],
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 6. FUEL STOCK DETAILS
  // ==========================================
  y = addSectionHeading(doc, "2. Fuel Stock Reconciliation", y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.3 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Fuel Type", "Opening Stock", "Fuel Received", "Total Available", "Fuel Sold", "Closing Stock"]],
    body: report.consolidatedFuelStock.slice(0, 2).map((row) => [
      row.fuelType,
      fmtLitres(row.openingStock),
      fmtLitres(row.fuelReceived),
      fmtLitres(row.totalAvailableStock),
      fmtLitres(row.fuelSold),
      fmtLitres(row.closingStock),
    ]),
    foot: report.consolidatedFuelStock.slice(2).map((row) => [
      row.fuelType,
      fmtLitres(row.openingStock),
      fmtLitres(row.fuelReceived),
      fmtLitres(row.totalAvailableStock),
      fmtLitres(row.fuelSold),
      fmtLitres(row.closingStock),
    ]),
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 7. LUBRICANT SALES DETAILS
  // ==========================================
  y = addSectionHeading(doc, "3. Lubricant Sales Details", y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Product Name", "Brand", "Pack Size", "Qty Sold", "Selling Price", "Total Amount"]],
    body: report.consolidatedLubricantSales.map((l) => [
      l.productName,
      l.brand,
      l.packSize,
      fmtNum(l.quantitySold),
      fmtINR(l.sellingPrice),
      fmtINR(l.totalSalesAmount),
    ]),
    foot: [
      [
        "Total Lubricant Sales",
        "",
        "",
        fmtNum(report.totalLubricantQty),
        "-",
        fmtINR(report.consolidatedFinancialSummary.totalLubricantRevenue),
      ],
    ],
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    columnStyles: {
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 8. SHIFT-WISE ACTIVITY
  // ==========================================
  y = addSectionHeading(doc, "4. Shift-Wise Operations Activity", y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Shift", "Timings", "Assigned Staff", "Petrol (L)", "Diesel (L)", "Total Revenue", "Closing Status"]],
    body: report.shiftSummary.map((sh) => [
      sh.shiftName,
      sh.timings,
      sh.assignedEmployees.join(", "),
      fmtNum(sh.petrolQtyLitres),
      fmtNum(sh.dieselQtyLitres),
      fmtINR(sh.totalShiftRevenue),
      sh.closingStatus,
    ]),
    columnStyles: {
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 9. EMPLOYEE ACTIVITY
  // ==========================================
  y = addSectionHeading(doc, "5. Employee Activity Report", y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Emp ID", "Employee Name", "Assigned Shift", "Attendance", "Duty Status", "Shift Completion", "Volume (L)"]],
    body: report.employeeActivity.map((emp) => [
      emp.employeeId,
      emp.employeeName,
      emp.assignedShift,
      emp.attendanceStatus,
      emp.dutyStatus,
      emp.shiftCompletionStatus,
      fmtNum(emp.fuelDispensedLitres),
    ]),
    columnStyles: {
      6: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 10. PAYMENT COLLECTION SUMMARY
  // ==========================================
  y = addSectionHeading(doc, "6. Payment Collection Summary", y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Payment Mode", "Transactions", "Share (%)", "Amount Collected"]],
    body: report.consolidatedPaymentSummary.map((p) => [
      p.method,
      fmtNum(p.transactionCount),
      `${p.percentage.toFixed(1)}%`,
      fmtINR(p.amount),
    ]),
    foot: [
      [
        "Total Collection",
        fmtNum(report.consolidatedPaymentSummary.reduce((s, p) => s + p.transactionCount, 0)),
        "100.0%",
        fmtINR(report.consolidatedFinancialSummary.totalRevenue),
      ],
    ],
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 11. OPERATING EXPENSES
  // ==========================================
  y = addSectionHeading(doc, "7. Operating Expenses", y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Expense Category", "Details", "Voucher Ref", "Amount"]],
    body: report.consolidatedExpenses.map((e) => [
      e.category,
      e.description,
      e.voucherNo,
      fmtINR(e.amount),
    ]),
    foot: [
      [
        "Total Operating Expenses",
        "",
        "",
        fmtINR(report.consolidatedFinancialSummary.operatingExpenses),
      ],
    ],
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
    columnStyles: {
      3: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // 12. FINAL FINANCIAL SUMMARY
  // ==========================================
  y = addSectionHeading(doc, "8. Final Financial Summary", y);
  const fin = report.consolidatedFinancialSummary;
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
    head: [["Financial Line Item", "Amount / Value"]],
    body: [
      ["Total Fuel Revenue (Petrol + Diesel)", fmtINR(fin.totalFuelRevenue)],
      ["Total Lubricant Revenue", fmtINR(fin.totalLubricantRevenue)],
      [
        { content: "Total Gross Revenue", styles: { fontStyle: "bold" } },
        { content: fmtINR(fin.totalRevenue), styles: { fontStyle: "bold" } },
      ],
      ["Less: Total Operating Expenses", fmtINR(fin.operatingExpenses)],
    ],
    foot: [
      [
        `Net Summary (Margin ${fin.netMarginPercent.toFixed(2)}%)`,
        fmtINR(fin.netSummary),
      ],
    ],
    footStyles: { fillColor: [209, 250, 229], textColor: [6, 95, 70], fontStyle: "bold" },
    columnStyles: {
      1: { halign: "right" },
    },
  });
  y = (doc.lastAutoTable?.finalY ?? y) + 6;

  // ==========================================
  // MULTI-DAY & MONTHLY DAILY BREAKDOWN
  // ==========================================
  if (report.isMultiDay && report.dailyBreakdown.length > 0) {
    y = addSectionHeading(
      doc,
      `9. Date-Wise Daily Breakdown (${bunkInfo.totalDays} Calendar Days)`,
      y
    );

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      styles: { fontSize: 7.2, cellPadding: 2 },
      headStyles: { fillColor: [15, 59, 95], textColor: 255, fontStyle: "bold" },
      head: [
        [
          "Date",
          "Petrol (L)",
          "Petrol Rev",
          "Diesel (L)",
          "Diesel Rev",
          "Lube Sales",
          "Expenses",
          "Daily Revenue",
          "Net Summary",
        ],
      ],
      body: report.dailyBreakdown.map((d) => [
        formatDisplayDate(d.date),
        fmtNum(d.petrolQtyLitres),
        fmtINR(d.petrolRevenue),
        fmtNum(d.dieselQtyLitres),
        fmtINR(d.dieselRevenue),
        fmtINR(d.lubricantRevenue),
        fmtINR(d.dailyExpenses),
        fmtINR(d.dailyRevenue),
        fmtINR(d.netSummary),
      ]),
      foot: [
        [
          `Consolidated (${bunkInfo.totalDays}d)`,
          fmtNum(fs.petrolQtyLitres),
          fmtINR(fs.petrolRevenue),
          fmtNum(fs.dieselQtyLitres),
          fmtINR(fs.dieselRevenue),
          fmtINR(fin.totalLubricantRevenue),
          fmtINR(fin.operatingExpenses),
          fmtINR(fin.totalRevenue),
          fmtINR(fin.netSummary),
        ],
      ],
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
        6: { halign: "right" },
        7: { halign: "right" },
        8: { halign: "right" },
      },
    });
  }

  // Page numbers & footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const pHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(14, pHeight - 13, pageWidth - 14, pHeight - 13);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `BunkOS ERP • ${bunkInfo.bunkName} (${bunkInfo.bunkCode}) • Demonstration Mock Report`,
      14,
      pHeight - 8.5
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pHeight - 8.5, {
      align: "right",
    });
  }

  return doc;
}

export function generatePdfBlobUrl(
  report: CompiledWorkReport,
  reportId?: string,
  generatedBy?: string
): string {
  const doc = buildWorkReportPdfDocument(report, reportId, generatedBy);
  const blob = doc.output("blob");
  return URL.createObjectURL(blob);
}

export function downloadWorkReportPdf(
  report: CompiledWorkReport,
  reportId?: string,
  generatedBy?: string
): void {
  const doc = buildWorkReportPdfDocument(report, reportId, generatedBy);
  const fileName = `BunkOS_${report.bunkInfo.bunkCode}_${report.bunkInfo.reportType}_${report.bunkInfo.fromDate}_to_${report.bunkInfo.toDate}.pdf`;
  doc.save(fileName);
}

export function triggerBlobDownload(blobUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
