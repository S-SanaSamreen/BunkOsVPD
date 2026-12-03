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
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface ICreditService {
  getCustomers(
    dealerId: string,
    filter?: CreditFilter,
    sortField?: CreditSortField,
    sortDirection?: CreditSortDirection
  ): Promise<CreditCustomer[]>;
  getCustomerById(id: string): Promise<CreditCustomer | null>;
  createCustomer(dealerId: string, data: CreditCustomerFormData): Promise<CreditCustomer>;
  updateCustomer(id: string, data: Partial<CreditCustomerFormData>): Promise<CreditCustomer>;
  updateCustomerStatus(id: string, status: CreditCustomer["status"]): Promise<CreditCustomer>;

  getTransactions(customerId: string): Promise<CreditTransaction[]>;
  getAllTransactions(dealerId: string): Promise<CreditTransaction[]>;

  getPayments(customerId: string): Promise<CreditPayment[]>;
  getAllPayments(dealerId: string): Promise<CreditPayment[]>;
  recordPayment(
    dealerId: string,
    userId: string,
    data: CreditPaymentFormData
  ): Promise<CreditPayment>;

  getAging(customerId: string): Promise<CreditAgingBucket>;
  getSummaryMetrics(dealerId: string): Promise<CreditSummaryMetrics>;
}

export class FastAPICreditService implements ICreditService {
  async getCustomers(
    _dealerId: string,
    filter?: CreditFilter,
    sortField?: CreditSortField,
    sortDirection: CreditSortDirection = "asc"
  ): Promise<CreditCustomer[]> {
    const rows = await apiClient.get<CreditCustomer[]>(
      `/credit/customers${buildQueryString({
        search: filter?.search,
        status: filter?.status,
        customerType: filter?.customerType,
        hasOutstanding: filter?.hasOutstanding ? true : undefined,
      })}`
    );

    if (sortField) {
      const factor = sortDirection === "desc" ? -1 : 1;
      rows.sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        if (typeof av === "number" && typeof bv === "number") {
          return (av - bv) * factor;
        }
        return String(av ?? "").localeCompare(String(bv ?? "")) * factor;
      });
    }
    return rows;
  }

  async getCustomerById(id: string): Promise<CreditCustomer | null> {
    try {
      return await apiClient.get<CreditCustomer>(`/credit/customers/${id}`);
    } catch {
      return null;
    }
  }

  async createCustomer(_dealerId: string, data: CreditCustomerFormData): Promise<CreditCustomer> {
    return apiClient.post<CreditCustomer>("/credit/customers", data);
  }

  async updateCustomer(
    id: string,
    data: Partial<CreditCustomerFormData>
  ): Promise<CreditCustomer> {
    return apiClient.patch<CreditCustomer>(`/credit/customers/${id}`, data);
  }

  async updateCustomerStatus(
    id: string,
    status: CreditCustomer["status"]
  ): Promise<CreditCustomer> {
    return apiClient.patch<CreditCustomer>(`/credit/customers/${id}`, { status });
  }

  async getTransactions(customerId: string): Promise<CreditTransaction[]> {
    return apiClient.get<CreditTransaction[]>(
      `/credit/transactions${buildQueryString({ customerId })}`
    );
  }

  async getAllTransactions(_dealerId: string): Promise<CreditTransaction[]> {
    return apiClient.get<CreditTransaction[]>("/credit/transactions");
  }

  async getPayments(customerId: string): Promise<CreditPayment[]> {
    return apiClient.get<CreditPayment[]>(
      `/credit/payments${buildQueryString({ customerId })}`
    );
  }

  async getAllPayments(_dealerId: string): Promise<CreditPayment[]> {
    return apiClient.get<CreditPayment[]>("/credit/payments");
  }

  async recordPayment(
    _dealerId: string,
    _userId: string,
    data: CreditPaymentFormData
  ): Promise<CreditPayment> {
    return apiClient.post<CreditPayment>("/credit/payments", data);
  }

  async getAging(customerId: string): Promise<CreditAgingBucket> {
    return apiClient.get<CreditAgingBucket>(`/credit/customers/${customerId}/aging`);
  }

  async getSummaryMetrics(_dealerId: string): Promise<CreditSummaryMetrics> {
    return apiClient.get<CreditSummaryMetrics>("/credit/summary");
  }
}

export const creditService: ICreditService = new FastAPICreditService();
