import { DailyOperationsSummary, OperationalTask, OperationalActivity } from "@/types/daily-operations";
import { ROUTES } from "@/lib/constants/routes";

export interface IDailyOperationsService {
  getDailyOperationsSummary(stationId: string, date: string): Promise<DailyOperationsSummary>;
  getOperationalTasks(stationId: string, date: string): Promise<OperationalTask[]>;
  getOperationalActivity(stationId: string, date: string): Promise<OperationalActivity[]>;
}

class MockDailyOperationsServiceImpl implements IDailyOperationsService {
  async getDailyOperationsSummary(stationId: string, date: string): Promise<DailyOperationsSummary> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return {
      stationId,
      date,
      activeShifts: 2,
      shiftsPendingVerification: 1,
      meterReadingsPending: 2,
      salesPendingReconciliation: 15,
      inventoryAlerts: 1,
      deliveryDiscrepancies: 0,
      openVariances: 3,
      maintenanceIssues: 2,
      complianceAlerts: 1,
    };
  }

  async getOperationalTasks(stationId: string, date: string): Promise<OperationalTask[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    return [
      {
        id: "tsk-001",
        category: "SHIFT",
        title: "Shift Verification Required",
        description: "Morning shift (Attendant: Rajesh Kumar) requires manager verification.",
        severity: "WARNING",
        status: "PENDING",
        relatedRoute: ROUTES.MANAGER.SHIFTS,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
      },
      {
        id: "tsk-002",
        category: "INVENTORY",
        title: "Low Stock Alert: MS (Petrol)",
        description: "Tank T1 has dropped below 15% capacity.",
        severity: "CRITICAL",
        status: "PENDING",
        relatedRoute: ROUTES.MANAGER.INVENTORY,
        createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 mins ago
      },
      {
        id: "tsk-003",
        category: "AUDIT",
        title: "Sales Variance Detected",
        description: "A variance of ₹1,250 found in recent reconciliation.",
        severity: "WARNING",
        status: "PENDING",
        relatedRoute: ROUTES.MANAGER.AUDIT,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        id: "tsk-004",
        category: "COMPLIANCE",
        title: "Fire Safety Certificate Expiring",
        description: "Certificate expires in 12 days.",
        severity: "INFO",
        status: "PENDING",
        relatedRoute: ROUTES.MANAGER.COMPLIANCE,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      }
    ];
  }

  async getOperationalActivity(stationId: string, date: string): Promise<OperationalActivity[]> {
    await new Promise(resolve => setTimeout(resolve, 350));
    return [
      {
        id: "act-001",
        category: "METER",
        description: "Evening shift meter readings submitted by Suresh.",
        timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        status: "SUCCESS",
        relatedRoute: ROUTES.MANAGER.METER_READINGS
      },
      {
        id: "act-002",
        category: "DELIVERY",
        description: "Tanker decantation verified for HSD (Diesel).",
        timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        status: "SUCCESS",
        relatedRoute: ROUTES.MANAGER.DELIVERIES
      },
      {
        id: "act-003",
        category: "SALES",
        description: "Fleet Khata payment reconciled for invoice #INV-8922.",
        timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
        status: "SUCCESS",
        relatedRoute: ROUTES.MANAGER.CREDIT
      }
    ];
  }
}

export const MockDailyOperationsService = new MockDailyOperationsServiceImpl();
