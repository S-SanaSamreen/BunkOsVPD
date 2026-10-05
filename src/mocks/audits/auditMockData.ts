import { AuditLog, ReconciliationRecord } from "@/types/audit";

const now = new Date();
const d1 = new Date(now.getTime() - 1000 * 60 * 30); // 30 mins ago
const d2 = new Date(now.getTime() - 1000 * 60 * 60 * 2); // 2 hours ago
const d3 = new Date(now.getTime() - 1000 * 60 * 60 * 24); // 1 day ago
const d4 = new Date(now.getTime() - 1000 * 60 * 60 * 48); // 2 days ago

export const mockAuditLogs: AuditLog[] = [
  {
    id: "audit-1",
    dealerId: "dealer-1",
    stationId: "station-1",
    entityType: "METER_READING",
    entityId: "meter-123",
    action: "SUBMITTED",
    description: "Shift closing meter readings submitted by attendant.",
    performedBy: "attendant-1",
    performedAt: d1.toISOString(),
    severity: "LOW",
    metadata: {
      shiftId: "shift-101",
      totalReadings: 4,
    }
  },
  {
    id: "audit-2",
    dealerId: "dealer-1",
    stationId: "station-1",
    entityType: "METER_READING",
    entityId: "meter-123",
    action: "RETURNED",
    description: "Meter readings returned for correction due to high variance on MS nozzle.",
    performedBy: "manager-1",
    performedAt: d2.toISOString(),
    severity: "MEDIUM",
    metadata: {
      shiftId: "shift-101",
      reason: "High variance on MS nozzle 1",
    }
  },
  {
    id: "audit-3",
    dealerId: "dealer-1",
    stationId: "station-2",
    entityType: "SALE",
    entityId: "sale-456",
    action: "VERIFIED",
    description: "Daily sales and payments reconciled and verified.",
    performedBy: "manager-2",
    performedAt: d3.toISOString(),
    severity: "LOW",
    metadata: {
      totalSales: 45000,
      totalPayments: 45000,
    }
  },
  {
    id: "audit-4",
    dealerId: "dealer-1",
    stationId: "station-1",
    entityType: "INVENTORY",
    entityId: "inv-789",
    action: "UPDATED",
    description: "Manual inventory dip adjustment applied.",
    performedBy: "manager-1",
    performedAt: d4.toISOString(),
    severity: "HIGH",
    metadata: {
      tankId: "tank-1",
      previousVolume: 12000,
      newVolume: 11500,
      variance: -500,
    }
  },
  {
    id: "audit-5",
    dealerId: "dealer-1",
    entityType: "USER",
    entityId: "user-999",
    action: "CREATED",
    description: "New station manager user account created.",
    performedBy: "dealer-1",
    performedAt: d4.toISOString(),
    severity: "LOW",
    metadata: {
      role: "STATION_MANAGER",
      assignedStations: ["station-2"]
    }
  }
];

export const mockReconciliationRecords: ReconciliationRecord[] = [
  {
    id: "recon-1",
    dealerId: "dealer-1",
    stationId: "station-1",
    reconciliationType: "METER_VARIANCE",
    referenceType: "METER_READING",
    referenceId: "meter-123",
    shiftId: "shift-101",
    expectedValue: 1050,
    actualValue: 1045,
    variance: -5,
    unit: "L",
    status: "OPEN",
    severity: "MEDIUM",
    identifiedAt: d1.toISOString(),
    identifiedBy: "system",
    createdAt: d1.toISOString(),
    updatedAt: d1.toISOString(),
  },
  {
    id: "recon-2",
    dealerId: "dealer-1",
    stationId: "station-1",
    reconciliationType: "PAYMENT_VARIANCE",
    referenceType: "PAYMENT_RECONCILIATION",
    referenceId: "pay-456",
    shiftId: "shift-102",
    expectedValue: 45000,
    actualValue: 44500,
    variance: -500,
    unit: "INR",
    status: "UNDER_REVIEW",
    severity: "HIGH",
    identifiedAt: d2.toISOString(),
    identifiedBy: "manager-1",
    reviewedBy: "manager-1",
    reviewedAt: new Date(d2.getTime() + 1000 * 60 * 15).toISOString(),
    createdAt: d2.toISOString(),
    updatedAt: new Date(d2.getTime() + 1000 * 60 * 15).toISOString(),
  },
  {
    id: "recon-3",
    dealerId: "dealer-1",
    stationId: "station-2",
    reconciliationType: "INVENTORY_VARIANCE",
    referenceType: "INVENTORY",
    referenceId: "inv-789",
    expectedValue: 12000,
    actualValue: 11500,
    variance: -500,
    unit: "L",
    status: "RESOLVED",
    severity: "CRITICAL",
    identifiedAt: d4.toISOString(),
    identifiedBy: "manager-2",
    reviewedBy: "dealer-1",
    reviewedAt: new Date(d4.getTime() + 1000 * 60 * 60).toISOString(),
    resolutionNotes: "Evaporation loss combined with a slight leak detected in the delivery pipe. Maintenance has been scheduled and inventory written off.",
    createdAt: d4.toISOString(),
    updatedAt: new Date(d4.getTime() + 1000 * 60 * 60).toISOString(),
  },
  {
    id: "recon-4",
    dealerId: "dealer-1",
    stationId: "station-1",
    reconciliationType: "SALES_VARIANCE",
    referenceType: "SALE",
    referenceId: "sale-999",
    shiftId: "shift-104",
    expectedValue: 1250,
    actualValue: 1250,
    variance: 0,
    unit: "L",
    status: "DISMISSED",
    severity: "LOW",
    identifiedAt: d3.toISOString(),
    identifiedBy: "manager-1",
    reviewedBy: "manager-1",
    reviewedAt: new Date(d3.getTime() + 1000 * 60 * 30).toISOString(),
    resolutionNotes: "False flag by system due to delayed sync. No actual variance.",
    createdAt: d3.toISOString(),
    updatedAt: new Date(d3.getTime() + 1000 * 60 * 30).toISOString(),
  }
];
