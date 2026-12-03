import { FuelPrice, FuelPriceRevision, FuelPriceUpdateFormData } from "@/types/fuel-price";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IFuelPriceService {
  getStationFuelPrices(stationId: string): Promise<FuelPrice[]>;
  getPriceRevisions(stationId: string, fuelTypeId?: string): Promise<FuelPriceRevision[]>;
  updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]>;
}

export class FastAPIFuelPriceService implements IFuelPriceService {
  async getStationFuelPrices(stationId: string): Promise<FuelPrice[]> {
    return apiClient.get<FuelPrice[]>(`/stations/${stationId}/fuel-prices`);
  }

  async getPriceRevisions(stationId: string, fuelTypeId?: string): Promise<FuelPriceRevision[]> {
    return apiClient.get<FuelPriceRevision[]>(
      `/stations/${stationId}/fuel-prices/revisions${buildQueryString({ fuelTypeId })}`
    );
  }

  async updateFuelPrices(data: FuelPriceUpdateFormData): Promise<FuelPrice[]> {
    return apiClient.put<FuelPrice[]>(`/stations/${data.stationId}/fuel-prices`, data);
  }
}

export const fuelPriceService: IFuelPriceService = new FastAPIFuelPriceService();
