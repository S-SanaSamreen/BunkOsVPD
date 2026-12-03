import {
  FuelInventory,
  InventoryMovement,
  InventoryAdjustmentRequest,
  InventoryAdjustmentFormData,
  InventoryFilter,
  MovementFilter,
  InventorySummaryMetrics,
} from "@/types/inventory";
import { apiClient, buildQueryString } from "@/lib/api/client";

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

export class FastAPIInventoryService implements IInventoryService {
  async getInventory(filter?: InventoryFilter): Promise<FuelInventory[]> {
    let result = await apiClient.get<FuelInventory[]>(
      `/inventory${buildQueryString({
        stationId: filter?.stationId,
        tankId: filter?.tankId,
        stockStatus: filter?.stockStatus,
      })}`
    );
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((inv) => inv.fuelType.id === filter.fuelTypeId);
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (inv) =>
          inv.fuelType.name.toLowerCase().includes(q) ||
          inv.fuelType.code.toLowerCase().includes(q) ||
          inv.tankId.toLowerCase().includes(q)
      );
    }
    return result;
  }

  async getInventoryById(id: string): Promise<FuelInventory | null> {
    const list = await this.getInventory();
    return list.find((inv) => inv.id === id) ?? null;
  }

  async getInventoryByTank(tankId: string): Promise<FuelInventory | null> {
    const list = await this.getInventory({ tankId });
    return list[0] ?? null;
  }

  async getMovements(filter?: MovementFilter): Promise<InventoryMovement[]> {
    let result = await apiClient.get<InventoryMovement[]>(
      `/inventory/movements${buildQueryString({
        stationId: filter?.stationId,
        tankId: filter?.tankId,
        movementType: filter?.movementType,
      })}`
    );
    if (filter?.fuelTypeId && filter.fuelTypeId !== "ALL") {
      result = result.filter((m) => m.fuelType.id === filter.fuelTypeId);
    }
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.toLowerCase().trim();
      result = result.filter(
        (m) =>
          m.fuelType.name.toLowerCase().includes(q) ||
          m.fuelType.code.toLowerCase().includes(q) ||
          (m.referenceId && m.referenceId.toLowerCase().includes(q)) ||
          (m.reason && m.reason.toLowerCase().includes(q)) ||
          m.tankId.toLowerCase().includes(q)
      );
    }
    return result;
  }

  async getAdjustmentRequests(stationId?: string): Promise<InventoryAdjustmentRequest[]> {
    return apiClient.get<InventoryAdjustmentRequest[]>(
      `/inventory/adjustments${buildQueryString({ stationId })}`
    );
  }

  async getSummary(stationId?: string): Promise<InventorySummaryMetrics> {
    return apiClient.get<InventorySummaryMetrics>(
      `/inventory/summary${buildQueryString({ stationId })}`
    );
  }

  async submitAdjustment(
    data: InventoryAdjustmentFormData,
    _requestedBy: string
  ): Promise<InventoryAdjustmentRequest> {
    return apiClient.post<InventoryAdjustmentRequest>("/inventory/adjustments", data);
  }

  async approveAdjustment(
    adjustmentId: string,
    _reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest> {
    return apiClient.post<InventoryAdjustmentRequest>(
      `/inventory/adjustments/${adjustmentId}/approve`,
      { reviewNotes }
    );
  }

  async rejectAdjustment(
    adjustmentId: string,
    _reviewedBy: string,
    reviewNotes?: string
  ): Promise<InventoryAdjustmentRequest> {
    return apiClient.post<InventoryAdjustmentRequest>(
      `/inventory/adjustments/${adjustmentId}/reject`,
      { reviewNotes }
    );
  }
}

export const inventoryService: IInventoryService = new FastAPIInventoryService();
