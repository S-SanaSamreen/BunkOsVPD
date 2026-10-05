import {
  FuelReceipt,
  FuelReceiptFormData,
  FuelReceiptDiscrepancyData,
  FuelReceiptVerificationData,
  FuelReceiptFilter,
  FuelReceiptSummaryMetrics,
} from "@/types/fuel-receipt";
import { mockFuelReceipts } from "@/mocks/fuel-receipts/fuelReceiptMockData";
import { mockFuelTanks } from "@/mocks/tanks/tankMockData";
import { mockFuelSuppliers } from "@/mocks/suppliers/supplierMockData";

/**
 * Service contract for Fuel Receipt / Tanker Delivery Operations (Module 15).
 * Decoupled from backend FastAPI endpoints for future integration.
 */
export interface IFuelReceiptService {
  getReceipts(filter?: FuelReceiptFilter): Promise<FuelReceipt[]>;
  getReceiptById(id: string): Promise<FuelReceipt | null>;
  createReceipt(data: FuelReceiptFormData, receivedBy: string): Promise<FuelReceipt>;
  updateReceipt(id: string, data: Partial<FuelReceiptFormData>): Promise<FuelReceipt>;
  submitReceipt(id: string): Promise<FuelReceipt>;
  recordDiscrepancy(id: string, data: FuelReceiptDiscrepancyData): Promise<FuelReceipt>;
  verifyReceipt(id: string, data: FuelReceiptVerificationData, verifiedBy: string): Promise<FuelReceipt>;
  getSummary(stationId?: string): Promise<FuelReceiptSummaryMetrics>;
}

/**
 * In-memory mock implementation of IFuelReceiptService for development & testing.
 */
export class MockFuelReceiptService implements IFuelReceiptService {
  private receipts: FuelReceipt[];

  constructor() {
    this.receipts = [...mockFuelReceipts];
  }

  async getReceipts(filter?: FuelReceiptFilter): Promise<FuelReceipt[]> {
    let result = [...this.receipts];

    if (filter?.stationId && filter.stationId !== "ALL") {
      result = result.filter((r) => r.stationId === filter.stationId);
    }

    if (filter?.supplierId && filter.supplierId !== "ALL") {
      result = result.filter((r) => r.supplierId === filter.supplierId);
    }

    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((r) => r.fuelType.id === filter.fuelTypeId);
    }

    if (filter?.status && filter.status !== "ALL") {
      result = result.filter((r) => r.status === filter.status);
    }

    if (filter?.dateFrom) {
      const from = new Date(filter.dateFrom).getTime();
      result = result.filter((r) => new Date(r.deliveryDate).getTime() >= from);
    }

    if (filter?.dateTo) {
      const to = new Date(filter.dateTo).getTime();
      result = result.filter((r) => new Date(r.deliveryDate).getTime() <= to);
    }

    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter((r) => {
        const tank = mockFuelTanks.find((t) => t.id === r.receivingTankId);
        return (
          r.deliveryNumber.toLowerCase().includes(q) ||
          r.tankerNumber.toLowerCase().includes(q) ||
          r.supplierName.toLowerCase().includes(q) ||
          r.supplierCode.toLowerCase().includes(q) ||
          r.fuelType.name.toLowerCase().includes(q) ||
          r.fuelType.code.toLowerCase().includes(q) ||
          (r.driverName && r.driverName.toLowerCase().includes(q)) ||
          (tank && tank.tankNumber.toLowerCase().includes(q)) ||
          (tank && tank.name.toLowerCase().includes(q))
        );
      });
    }

    // Sort newest first by default
    return result.sort(
      (a, b) => new Date(b.deliveryDate).getTime() - new Date(a.deliveryDate).getTime()
    );
  }

  async getReceiptById(id: string): Promise<FuelReceipt | null> {
    return this.receipts.find((r) => r.id === id) || null;
  }

  async createReceipt(
    data: FuelReceiptFormData,
    receivedBy: string
  ): Promise<FuelReceipt> {
    // Validate station-tank relationship
    const tank = mockFuelTanks.find((t) => t.id === data.receivingTankId);
    if (!tank) {
      throw new Error(`Tank ${data.receivingTankId} not found.`);
    }
    if (tank.stationId !== data.stationId) {
      throw new Error(
        `Tank ${data.receivingTankId} does not belong to station ${data.stationId}.`
      );
    }

    // Validate supplier
    const supplier = mockFuelSuppliers.find((s) => s.id === data.supplierId);
    if (!supplier) {
      throw new Error(`Supplier ${data.supplierId} not found.`);
    }

    // Validate quantities
    if (data.expectedQuantity <= 0) {
      throw new Error("Expected quantity must be positive.");
    }
    if (data.receivedQuantity < 0) {
      throw new Error("Received quantity cannot be negative.");
    }

    const now = new Date().toISOString();
    const variance = data.receivedQuantity - data.expectedQuantity;

    const newReceipt: FuelReceipt = {
      id: `fr-${Date.now().toString().slice(-6)}`,
      stationId: data.stationId,
      supplierId: data.supplierId,
      supplierName: supplier.name,
      supplierCode: supplier.code,
      deliveryNumber: data.deliveryNumber.trim(),
      tankerNumber: data.tankerNumber.trim(),
      driverName: data.driverName?.trim() || undefined,
      deliveryDate: data.deliveryDate,
      receivingTankId: data.receivingTankId,
      fuelType: tank.fuelType,
      expectedQuantity: data.expectedQuantity,
      receivedQuantity: data.receivedQuantity,
      unit: "Litres",
      variance,
      status: "Received",
      receivedBy,
      notes: data.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.receipts.unshift(newReceipt);
    return newReceipt;
  }

  async updateReceipt(
    id: string,
    data: Partial<FuelReceiptFormData>
  ): Promise<FuelReceipt> {
    const idx = this.receipts.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new Error("Fuel receipt not found.");
    }

    const receipt = this.receipts[idx];
    if (receipt.status !== "Draft" && receipt.status !== "Received") {
      throw new Error(`Cannot update receipt with status "${receipt.status}".`);
    }

    const now = new Date().toISOString();
    const expectedQty = data.expectedQuantity ?? receipt.expectedQuantity;
    const receivedQty = data.receivedQuantity ?? receipt.receivedQuantity;

    const updated: FuelReceipt = {
      ...receipt,
      ...data,
      variance: receivedQty - expectedQty,
      updatedAt: now,
    };

    this.receipts[idx] = updated;
    return updated;
  }

  async submitReceipt(id: string): Promise<FuelReceipt> {
    const idx = this.receipts.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new Error("Fuel receipt not found.");
    }

    const receipt = this.receipts[idx];
    if (receipt.status !== "Draft" && receipt.status !== "Received") {
      throw new Error(`Cannot submit receipt with status "${receipt.status}".`);
    }

    const now = new Date().toISOString();
    const updated: FuelReceipt = {
      ...receipt,
      status: "Under Verification",
      updatedAt: now,
    };

    this.receipts[idx] = updated;
    return updated;
  }

  async recordDiscrepancy(
    id: string,
    data: FuelReceiptDiscrepancyData
  ): Promise<FuelReceipt> {
    const idx = this.receipts.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new Error("Fuel receipt not found.");
    }

    const receipt = this.receipts[idx];
    if (receipt.status !== "Received" && receipt.status !== "Under Verification") {
      throw new Error(
        `Cannot record discrepancy for receipt with status "${receipt.status}".`
      );
    }

    if (!data.discrepancyReason?.trim()) {
      throw new Error("Discrepancy reason is required.");
    }

    const now = new Date().toISOString();
    const updated: FuelReceipt = {
      ...receipt,
      status: "Discrepancy",
      discrepancyReason: data.discrepancyReason.trim(),
      notes: data.notes?.trim() || receipt.notes,
      updatedAt: now,
    };

    this.receipts[idx] = updated;
    return updated;
  }

  async verifyReceipt(
    id: string,
    data: FuelReceiptVerificationData,
    verifiedBy: string
  ): Promise<FuelReceipt> {
    const idx = this.receipts.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new Error("Fuel receipt not found.");
    }

    const receipt = this.receipts[idx];
    const allowedStatuses = ["Received", "Under Verification", "Discrepancy"];
    if (!allowedStatuses.includes(receipt.status)) {
      throw new Error(
        `Cannot ${data.action} receipt with status "${receipt.status}".`
      );
    }

    const now = new Date().toISOString();

    if (data.action === "verify") {
      const updated: FuelReceipt = {
        ...receipt,
        status: "Verified",
        verifiedBy,
        verifiedAt: now,
        updatedAt: now,
      };
      this.receipts[idx] = updated;
      return updated;
    } else {
      // Return for correction
      if (!data.returnReason?.trim()) {
        throw new Error("Return reason is mandatory.");
      }
      const updated: FuelReceipt = {
        ...receipt,
        status: "Returned",
        returnedBy: verifiedBy,
        returnedAt: now,
        returnReason: data.returnReason.trim(),
        updatedAt: now,
      };
      this.receipts[idx] = updated;
      return updated;
    }
  }

  async getSummary(stationId?: string): Promise<FuelReceiptSummaryMetrics> {
    let relevant = [...this.receipts];
    if (stationId && stationId !== "ALL") {
      relevant = relevant.filter((r) => r.stationId === stationId);
    }

    return {
      totalDeliveries: relevant.length,
      totalFuelReceived: relevant
        .filter((r) => r.status !== "Draft" && r.status !== "Returned")
        .reduce((sum, r) => sum + r.receivedQuantity, 0),
      pendingVerification: relevant.filter(
        (r) => r.status === "Received" || r.status === "Under Verification"
      ).length,
      discrepancyDeliveries: relevant.filter(
        (r) => r.status === "Discrepancy"
      ).length,
      verifiedDeliveries: relevant.filter(
        (r) => r.status === "Verified"
      ).length,
    };
  }
}

/**
 * Singleton service instance.
 */
export const fuelReceiptService = new MockFuelReceiptService();
