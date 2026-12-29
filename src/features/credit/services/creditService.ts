import {
  CreditCustomer,
  CreditTransaction,
  CreditPayment,
  CreditAgingBucket,
  CreditSummaryMetrics,
  CreditCustomerFormData,
  CreditPaymentFormData,
  CreditFilter,
  CreditSortField,
  CreditSortDirection,
} from "@/types/credit";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface ICreditService {
  getCustomers(
    dealerId: string,
    filter?: CreditFilter,
    sortField?: CreditSortField,
    sortDirection?: CreditSortDirection,
    stationId?: string
  ): Promise<CreditCustomer[]>;
  getCustomerById(id: string): Promise<CreditCustomer | null>;
  createCustomer(dealerId: string, data: CreditCustomerFormData): Promise<CreditCustomer>;
  updateCustomer(id: string, data: Partial<CreditCustomerFormData>): Promise<CreditCustomer>;
  updateCustomerStatus(id: string, status: CreditCustomer["status"]): Promise<CreditCustomer>;

  getTransactions(customerId: string): Promise<CreditTransaction[]>;
  getAllTransactions(dealerId: string, stationId?: string): Promise<CreditTransaction[]>;

  getPayments(customerId: string): Promise<CreditPayment[]>;
  getAllPayments(dealerId: string, stationId?: string): Promise<CreditPayment[]>;
  recordPayment(dealerId: string, userId: string, data: CreditPaymentFormData): Promise<CreditPayment>;

  getAging(customerId: string): Promise<CreditAgingBucket>;
  getSummaryMetrics(dealerId: string, stationId?: string): Promise<CreditSummaryMetrics>;
}

export class ApiCreditService implements ICreditService {
  async getCustomers(
    dealerId: string,
    filter?: CreditFilter,
    sortField?: CreditSortField,
    sortDirection?: CreditSortDirection,
    stationId?: string
  ): Promise<CreditCustomer[]> {
    const params = new URLSearchParams({ dealerId });
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    if (filter?.search) params.set("search", filter.search);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.customerType && filter.customerType !== "ALL") params.set("customerType", filter.customerType);
    if (filter?.hasOutstanding) params.set("hasOutstanding", "true");
    if (sortField) params.set("sortField", sortField);
    if (sortDirection) params.set("sortDirection", sortDirection);
    return apiFetch<CreditCustomer[]>(`/credit/customers?${params.toString()}`);
  }

  async getCustomerById(id: string): Promise<CreditCustomer | null> {
    try {
      return await apiFetch<CreditCustomer>(`/credit/customers/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async createCustomer(dealerId: string, data: CreditCustomerFormData): Promise<CreditCustomer> {
    return apiFetch<CreditCustomer>("/credit/customers", {
      method: "POST",
      body: JSON.stringify({ ...data, dealerId }),
    });
  }

  async updateCustomer(id: string, data: Partial<CreditCustomerFormData>): Promise<CreditCustomer> {
    return apiFetch<CreditCustomer>(`/credit/customers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async updateCustomerStatus(
    id: string,
    status: CreditCustomer["status"]
  ): Promise<CreditCustomer> {
    return apiFetch<CreditCustomer>(`/credit/customers/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getTransactions(customerId: string): Promise<CreditTransaction[]> {
    const params = new URLSearchParams({ customerId });
    return apiFetch<CreditTransaction[]>(`/credit/transactions?${params.toString()}`);
  }

  async getAllTransactions(dealerId: string, stationId?: string): Promise<CreditTransaction[]> {
    const params = new URLSearchParams({ dealerId });
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    return apiFetch<CreditTransaction[]>(`/credit/transactions?${params.toString()}`);
  }

  async getPayments(customerId: string): Promise<CreditPayment[]> {
    const params = new URLSearchParams({ customerId });
    return apiFetch<CreditPayment[]>(`/credit/payments?${params.toString()}`);
  }

  async getAllPayments(dealerId: string, stationId?: string): Promise<CreditPayment[]> {
    const params = new URLSearchParams({ dealerId });
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    return apiFetch<CreditPayment[]>(`/credit/payments?${params.toString()}`);
  }

  async recordPayment(
    dealerId: string,
    userId: string,
    data: CreditPaymentFormData
  ): Promise<CreditPayment> {
    return apiFetch<CreditPayment>("/credit/payments", {
      method: "POST",
      body: JSON.stringify({ ...data, dealerId, userId }),
    });
  }

  async getAging(customerId: string): Promise<CreditAgingBucket> {
    return apiFetch<CreditAgingBucket>(
      `/credit/customers/${encodeURIComponent(customerId)}/aging`
    );
  }

  async getSummaryMetrics(dealerId: string, stationId?: string): Promise<CreditSummaryMetrics> {
    const params = new URLSearchParams({ dealerId });
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    return apiFetch<CreditSummaryMetrics>(`/credit/summary?${params.toString()}`);
  }
}

export { ApiCreditService as MockCreditService };
export const creditService = new ApiCreditService();
