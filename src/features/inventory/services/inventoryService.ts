import {
  FuelInventory,
  InventoryMovement,
  InventoryAdjustmentRequest,
  InventoryAdjustmentFormData,
  InventoryFilter,
  MovementFilter,
  InventorySummaryMetrics,
} from "@/types/inventory";
import {
  mockFuelInventories,
  mockInventoryMovements,
  mockAdjustmentRequests,
  calculateStockStatus,
} from "@/mocks/inventory/inventoryMockData";
import { mockFuelTanks } from "@/mocks/tanks/tankMockData";

/**
 * Service contract for Fuel Inventory Operations (Module 14).
 * Decoupled from backend FastAPI endpoints.
 */
export interface IInventoryService {
  getInventory(filter?: InventoryFilter): Promise<FuelInventory[]>;
  getInventoryById(id: string): Promise<FuelInventory | null>;
  getInventoryByTank(tankId: string): Promise<FuelInventory | null>;
  getMovements(filter?: MovementFilter): Promise<InventoryMovement[]>;
  getAdjustmentRequests(stationId?: string): Promise<InventoryAdjustmentRequest[]>;
  getSummary(stationId?: string): Promise<InventorySummaryMetrics>;
  submitAdjustment(
    data: InventoryAdjustmentFormData,
    requestedBy: string
  ): Promise<InventoryAdjustmentRequest>;
  approveAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest>;
  rejectAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest>;
}

/**
 * In-memory mock implementation of IInventoryService for development & testing.
 */
export class MockInventoryService implements IInventoryService {
  private inventories: FuelInventory[];
  private movements: InventoryMovement[];
  private adjustmentRequests: InventoryAdjustmentRequest[];

  constructor() {
    this.inventories = [...mockFuelInventories];
    this.movements = [...mockInventoryMovements];
    this.adjustmentRequests = [...mockAdjustmentRequests];
  }

  async getInventory(filter?: InventoryFilter): Promise<FuelInventory[]> {
    let result = [...this.inventories];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((inv) => inv.stationId === filter.stationId);
    }

    if (filter?.tankId && filter.tankId !== "ALL") {
      result = result.filter((inv) => inv.tankId === filter.tankId);
    }

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((inv) => inv.fuelType.id === filter.fuelTypeId);
    }

    if (filter?.stockStatus && filter.stockStatus !== "ALL") {
      result = result.filter((inv) => inv.stockStatus === filter.stockStatus);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter((inv) => {
        const tank = mockFuelTanks.find((t) => t.id === inv.tankId);
        return (
          inv.fuelType.name.toLowerCase().includes(q) ||
          inv.fuelType.code.toLowerCase().includes(q) ||
          (tank && tank.tankNumber.toLowerCase().includes(q)) ||
          (tank && tank.name.toLowerCase().includes(q))
        );
      });
    }

    return result;
  }

  async getInventoryById(id: string): Promise<FuelInventory | null> {
    return this.inventories.find((inv) => inv.id === id) || null;
  }

  async getInventoryByTank(tankId: string): Promise<FuelInventory | null> {
    return this.inventories.find((inv) => inv.tankId === tankId) || null;
  }

  async getMovements(filter?: MovementFilter): Promise<InventoryMovement[]> {
    let result = [...this.movements];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((m) => m.stationId === filter.stationId);
    }

    if (filter?.tankId && filter.tankId !== "ALL") {
      result = result.filter((m) => m.tankId === filter.tankId);
    }

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((m) => m.fuelType.id === filter.fuelTypeId);
    }

    if (filter?.movementType && filter.movementType !== "ALL") {
      result = result.filter((m) => m.movementType === filter.movementType);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter((m) => {
        const tank = mockFuelTanks.find((t) => t.id === m.tankId);
        return (
          m.fuelType.name.toLowerCase().includes(q) ||
          m.fuelType.code.toLowerCase().includes(q) ||
          (m.referenceId && m.referenceId.toLowerCase().includes(q)) ||
          (m.reason && m.reason.toLowerCase().includes(q)) ||
          (tank && tank.tankNumber.toLowerCase().includes(q))
        );
      });
    }

    // Sort newest movements first
    return result.sort(
      (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    );
  }

  async getAdjustmentRequests(
    stationId?: string
  ): Promise<InventoryAdjustmentRequest[]> {
    let list = [...this.adjustmentRequests];
    if (stationId && stationId !== "ALL") {
      list = list.filter((r) => r.stationId === stationId);
    }
    return list.sort(
      (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
    );
  }

  async getSummary(stationId?: string): Promise<InventorySummaryMetrics> {
    let relevant = [...this.inventories];
    if (stationId && stationId !== "ALL") {
      relevant = relevant.filter((inv) => inv.stationId === stationId);
    }

    const totalFuelStock = relevant.reduce((sum, inv) => sum + inv.closingStock, 0);
    const totalCapacity = relevant.reduce((sum, inv) => sum + inv.tankCapacity, 0);
    const totalFuelReceived = relevant.reduce((sum, inv) => sum + inv.fuelReceived, 0);
    const totalFuelDispensed = relevant.reduce((sum, inv) => sum + inv.fuelDispensed, 0);
    const lowStockTanksCount = relevant.filter((inv) => inv.stockStatus === "Low").length;
    const criticalStockTanksCount = relevant.filter(
      (inv) => inv.stockStatus === "Critical"
    ).length;

    let adjustmentsList = [...this.adjustmentRequests];
    if (stationId && stationId !== "ALL") {
      adjustmentsList = adjustmentsList.filter((a) => a.stationId === stationId);
    }
    const pendingAdjustmentsCount = adjustmentsList.filter(
      (a) => a.status === "Pending"
    ).length;

    return {
      totalFuelStock,
      totalCapacity,
      totalFuelReceived,
      totalFuelDispensed,
      lowStockTanksCount,
      criticalStockTanksCount,
      pendingAdjustmentsCount,
    };
  }

  async submitAdjustment(
    data: InventoryAdjustmentFormData,
    requestedBy: string
  ): Promise<InventoryAdjustmentRequest> {
    if (!data.stationId || !data.tankId) {
      throw new Error("Station and Tank are mandatory for adjustment.");
    }
    if (data.adjustmentQuantity === 0) {
      throw new Error("Adjustment quantity cannot be 0.");
    }
    if (!data.notes?.trim()) {
      throw new Error("Reason notes are required for physical stock adjustment.");
    }

    const tank = mockFuelTanks.find((t) => t.id === data.tankId);
    if (!tank) {
      throw new Error(`Tank ${data.tankId} not found.`);
    }

    const now = new Date().toISOString();
    const newReq: InventoryAdjustmentRequest = {
      id: `adj-req-${Date.now().toString().slice(-6)}`,
      stationId: data.stationId,
      tankId: data.tankId,
      fuelType: tank.fuelType,
      adjustmentQuantity: data.adjustmentQuantity,
      reason: data.reason,
      notes: data.notes.trim(),
      status: "Pending",
      requestedBy,
      requestedAt: now,
      createdAt: now,
    };

    this.adjustmentRequests.unshift(newReq);
    return newReq;
  }

  async approveAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest> {
    const idx = this.adjustmentRequests.findIndex((r) => r.id === adjustmentId);
    if (idx === -1) {
      throw new Error("Adjustment request not found.");
    }

    const req = this.adjustmentRequests[idx];
    if (req.status !== "Pending") {
      throw new Error(`Cannot approve adjustment with status "${req.status}".`);
    }

    const now = new Date().toISOString();
    const updatedReq: InventoryAdjustmentRequest = {
      ...req,
      status: "Approved",
      reviewedBy,
      reviewedAt: now,
      reviewNotes: reviewNotes?.trim(),
    };
    this.adjustmentRequests[idx] = updatedReq;

    // Apply adjustment to tank inventory position
    const invIdx = this.inventories.findIndex((i) => i.tankId === req.tankId);
    if (invIdx !== -1) {
      const cur = this.inventories[invIdx];
      const newAdj = cur.adjustments + req.adjustmentQuantity;
      const newClosing = cur.openingStock + cur.fuelReceived - cur.fuelDispensed + newAdj;
      const newAvailable = Math.max(0, cur.tankCapacity - newClosing);
      const newPercentage = Number(((newClosing / cur.tankCapacity) * 100).toFixed(2));
      const tank = mockFuelTanks.find((t) => t.id === req.tankId);
      const operatingStatus = tank?.operatingStatus || "Open";

      this.inventories[invIdx] = {
        ...cur,
        adjustments: newAdj,
        closingStock: newClosing,
        availableCapacity: newAvailable,
        stockLevelPercentage: newPercentage,
        stockStatus: calculateStockStatus(newPercentage, operatingStatus),
        lastUpdatedAt: now,
        updatedAt: now,
      };
    }

    // Record in physical movement ledger
    const newMovement: InventoryMovement = {
      id: `mov-${Date.now().toString().slice(-6)}`,
      stationId: req.stationId,
      tankId: req.tankId,
      fuelType: req.fuelType,
      movementType: "ADJUSTMENT",
      quantity: req.adjustmentQuantity,
      unit: "Litres",
      referenceType: "MANUAL_ADJUSTMENT",
      referenceId: req.id,
      reason: `${req.reason}: ${req.notes}`,
      notes: reviewNotes || "Approved physical stock adjustment",
      recordedBy: reviewedBy,
      recordedAt: now,
      status: "Approved",
      createdAt: now,
    };
    this.movements.unshift(newMovement);

    return updatedReq;
  }

  async rejectAdjustment(
    adjustmentId: string,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest> {
    const idx = this.adjustmentRequests.findIndex((r) => r.id === adjustmentId);
    if (idx === -1) {
      throw new Error("Adjustment request not found.");
    }

    const req = this.adjustmentRequests[idx];
    if (req.status !== "Pending") {
      throw new Error(`Cannot reject adjustment with status "${req.status}".`);
    }

    const now = new Date().toISOString();
    const updatedReq: InventoryAdjustmentRequest = {
      ...req,
      status: "Rejected",
      reviewedBy,
      reviewedAt: now,
      reviewNotes: reviewNotes?.trim() || "Rejected by reviewer",
    };
    this.adjustmentRequests[idx] = updatedReq;
    return updatedReq;
  }
}

/**
 * Singleton service instance.
 */
export const inventoryService = new MockInventoryService();
