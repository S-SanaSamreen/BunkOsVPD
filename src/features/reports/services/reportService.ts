import { ReportCategory, ReportFilter, ReportDataset } from "@/types/reports";

export interface IReportService {
  getReport(category: ReportCategory, filter: ReportFilter): Promise<ReportDataset>;
}

class MockReportServiceImpl implements IReportService {
  async getReport(category: ReportCategory, filter: ReportFilter): Promise<ReportDataset> {
    await new Promise(resolve => setTimeout(resolve, 600));

    // Common randomizer seeded by filter to keep it semi-deterministic in demo
    const baseValue = filter.stationId && filter.stationId !== "ALL" ? 15000 : 45000;

    switch (category) {
      case "SALES":
        return {
          columns: [
            { key: "date", label: "Date" },
            { key: "station", label: "Station" },
            { key: "fuelType", label: "Fuel Type" },
            { key: "quantity", label: "Quantity (L)", isNumeric: true },
            { key: "amount", label: "Amount", isNumeric: true },
          ],
          rows: Array.from({ length: 5 }).map((_, i) => ({
            id: `row-${i}`,
            date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
            station: filter.stationId && filter.stationId !== "ALL" ? filter.stationId : "Station A",
            fuelType: i % 2 === 0 ? "MS" : "HSD",
            quantity: 100 + i * 10,
            amount: 10000 + i * 1000,
          })),
          metrics: [
            { id: "total-sales", label: "Total Sales", value: baseValue, isCurrency: true },
            { id: "total-qty", label: "Total Quantity", value: "4,500 L" },
            { id: "avg-rate", label: "Average Rate", value: 102.5, isCurrency: true },
            { id: "tx-count", label: "Transactions", value: 45 },
          ]
        };

      case "FUEL_INVENTORY":
        return {
          columns: [
            { key: "tank", label: "Tank" },
            { key: "fuelType", label: "Fuel Type" },
            { key: "opening", label: "Opening (L)", isNumeric: true },
            { key: "receipts", label: "Receipts (L)", isNumeric: true },
            { key: "dispensed", label: "Dispensed (L)", isNumeric: true },
            { key: "closing", label: "Closing (L)", isNumeric: true },
          ],
          rows: [
            { id: "t1", tank: "Tank 1", fuelType: "MS", opening: 5000, receipts: 2000, dispensed: 1500, closing: 5500 },
            { id: "t2", tank: "Tank 2", fuelType: "HSD", opening: 8000, receipts: 0, dispensed: 2500, closing: 5500 },
          ],
          metrics: [
            { id: "opening", label: "Total Opening", value: "13,000 L" },
            { id: "received", label: "Total Received", value: "2,000 L" },
            { id: "dispensed", label: "Total Dispensed", value: "4,000 L" },
            { id: "closing", label: "Total Closing", value: "11,000 L" },
          ]
        };
      
      // Default fallback for others
      default:
        return {
          columns: [
            { key: "date", label: "Date" },
            { key: "description", label: "Description" },
            { key: "status", label: "Status" },
          ],
          rows: [
            { id: "1", date: new Date().toISOString().split('T')[0], description: "Sample record 1", status: "Completed" },
            { id: "2", date: new Date().toISOString().split('T')[0], description: "Sample record 2", status: "Pending" },
          ],
          metrics: [
            { id: "total", label: "Total Records", value: 2 },
            { id: "pending", label: "Pending", value: 1 },
          ]
        };
    }
  }
}

export const MockReportService = new MockReportServiceImpl();
