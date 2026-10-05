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
import {
  MOCK_CREDIT_CUSTOMERS,
  MOCK_CREDIT_TRANSACTIONS,
  MOCK_CREDIT_PAYMENTS,
} from "@/mocks/credit/creditMockData";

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
  recordPayment(dealerId: string, userId: string, data: CreditPaymentFormData): Promise<CreditPayment>;

  getAging(customerId: string): Promise<CreditAgingBucket>;
  getSummaryMetrics(dealerId: string): Promise<CreditSummaryMetrics>;
}

export class MockCreditService implements ICreditService {
  private customers: CreditCustomer[] = [...MOCK_CREDIT_CUSTOMERS];
  private transactions: CreditTransaction[] = [...MOCK_CREDIT_TRANSACTIONS];
  private payments: CreditPayment[] = [...MOCK_CREDIT_PAYMENTS];

  private delay(ms: number = 500) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getCustomers(
    dealerId: string,
    filter?: CreditFilter,
    sortField?: CreditSortField,
    sortDirection?: CreditSortDirection
  ): Promise<CreditCustomer[]> {
    await this.delay();
    let filtered = this.customers.filter((c) => c.dealerId === dealerId);

    if (filter) {
      if (filter.search) {
        const query = filter.search.toLowerCase();
        filtered = filtered.filter(
          (c) =>
            c.customerName.toLowerCase().includes(query) ||
            c.customerCode.toLowerCase().includes(query) ||
            (c.phone && c.phone.includes(query))
        );
      }
      if (filter.status && filter.status !== "ALL") {
        filtered = filtered.filter((c) => c.status === filter.status);
      }
      if (filter.customerType && filter.customerType !== "ALL") {
        filtered = filtered.filter((c) => c.customerType === filter.customerType);
      }
      if (filter.hasOutstanding) {
        filtered = filtered.filter((c) => c.currentOutstanding > 0);
      }
    }

    if (sortField) {
      filtered.sort((a, b) => {
        const aVal = a[sortField];
        const bVal = b[sortField];
        if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
        if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
    }

    return [...filtered];
  }

  async getCustomerById(id: string): Promise<CreditCustomer | null> {
    await this.delay(200);
    const customer = this.customers.find((c) => c.id === id);
    return customer ? { ...customer } : null;
  }

  async createCustomer(dealerId: string, data: CreditCustomerFormData): Promise<CreditCustomer> {
    await this.delay();
    
    // Simple mock uniqueness check
    if (this.customers.some((c) => c.dealerId === dealerId && c.customerCode === data.customerCode)) {
      throw new Error(`Customer Code ${data.customerCode} already exists.`);
    }

    const newCustomer: CreditCustomer = {
      ...data,
      id: `cust-${Date.now()}`,
      dealerId,
      currentOutstanding: 0,
      availableCredit: data.creditLimit,
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.customers = [newCustomer, ...this.customers];
    return { ...newCustomer };
  }

  async updateCustomer(id: string, data: Partial<CreditCustomerFormData>): Promise<CreditCustomer> {
    await this.delay();
    const index = this.customers.findIndex((c) => c.id === id);
    if (index === -1) throw new Error("Customer not found");

    const existing = this.customers[index];
    
    // Optional mock code check
    if (data.customerCode && data.customerCode !== existing.customerCode) {
      if (this.customers.some((c) => c.dealerId === existing.dealerId && c.customerCode === data.customerCode)) {
        throw new Error(`Customer Code ${data.customerCode} already exists.`);
      }
    }

    const newLimit = data.creditLimit ?? existing.creditLimit;
    const newAvailable = newLimit - existing.currentOutstanding;

    const updated = {
      ...existing,
      ...data,
      creditLimit: newLimit,
      availableCredit: newAvailable,
      updatedAt: new Date().toISOString(),
    };

    this.customers[index] = updated;
    return { ...updated };
  }

  async updateCustomerStatus(id: string, status: CreditCustomer["status"]): Promise<CreditCustomer> {
    await this.delay();
    const index = this.customers.findIndex((c) => c.id === id);
    if (index === -1) throw new Error("Customer not found");

    const updated = {
      ...this.customers[index],
      status,
      updatedAt: new Date().toISOString(),
    };
    this.customers[index] = updated;
    return { ...updated };
  }

  async getTransactions(customerId: string): Promise<CreditTransaction[]> {
    await this.delay(300);
    return this.transactions
      .filter((t) => t.customerId === customerId)
      .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
  }

  async getAllTransactions(dealerId: string): Promise<CreditTransaction[]> {
    await this.delay(400);
    return this.transactions
      .filter((t) => t.dealerId === dealerId)
      .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
  }

  async getPayments(customerId: string): Promise<CreditPayment[]> {
    await this.delay(300);
    return this.payments
      .filter((p) => p.customerId === customerId)
      .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }

  async getAllPayments(dealerId: string): Promise<CreditPayment[]> {
    await this.delay(400);
    return this.payments
      .filter((p) => p.dealerId === dealerId)
      .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }

  async recordPayment(dealerId: string, userId: string, data: CreditPaymentFormData): Promise<CreditPayment> {
    await this.delay();
    const customerIdx = this.customers.findIndex((c) => c.id === data.customerId);
    if (customerIdx === -1) throw new Error("Customer not found");

    const customer = this.customers[customerIdx];

    // 1. Create Payment Record
    const newPayment: CreditPayment = {
      id: `pay-${Date.now()}`,
      dealerId,
      customerId: data.customerId,
      paymentNumber: `CPY-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`,
      paymentDate: data.paymentDate,
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      referenceNumber: data.referenceNumber,
      notes: data.notes,
      recordedBy: userId,
      createdAt: new Date().toISOString(),
    };
    this.payments = [newPayment, ...this.payments];

    // 2. Create Transaction Ledger Entry
    const newTxn: CreditTransaction = {
      id: `txn-${Date.now()}`,
      dealerId,
      customerId: data.customerId,
      transactionNumber: `CTX-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`,
      transactionDate: data.paymentDate,
      description: data.notes || "Payment Received",
      amount: -data.amount, // Payments reduce outstanding
      transactionType: "PAYMENT",
      referenceType: "PAYMENT",
      referenceId: newPayment.id,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    };
    this.transactions = [newTxn, ...this.transactions];

    // 3. Update Customer Balance
    const newOutstanding = customer.currentOutstanding - data.amount;
    const newAvailable = customer.creditLimit - newOutstanding;
    this.customers[customerIdx] = {
      ...customer,
      currentOutstanding: newOutstanding,
      availableCredit: newAvailable,
      updatedAt: new Date().toISOString(),
    };

    return { ...newPayment };
  }

  async getAging(customerId: string): Promise<CreditAgingBucket> {
    await this.delay(200);
    const customer = this.customers.find((c) => c.id === customerId);
    if (!customer || customer.currentOutstanding <= 0) {
      return {
        current: 0,
        days1To30: 0,
        days31To60: 0,
        days61To90: 0,
        over90: 0,
      };
    }

    // Mock aging calculation based on outstanding
    const out = customer.currentOutstanding;
    return {
      current: out * 0.4,
      days1To30: out * 0.3,
      days31To60: out * 0.2,
      days61To90: out * 0.1,
      over90: 0,
    };
  }

  async getSummaryMetrics(dealerId: string): Promise<CreditSummaryMetrics> {
    await this.delay(300);
    const dealerCustomers = this.customers.filter((c) => c.dealerId === dealerId);
    
    let totalCreditLimit = 0;
    let totalOutstanding = 0;
    let totalAvailableCredit = 0;
    let activeCustomers = 0;
    let suspendedCustomers = 0;
    let overdueAmount = 0; // Mock calculation

    dealerCustomers.forEach((c) => {
      totalCreditLimit += c.creditLimit;
      totalOutstanding += c.currentOutstanding;
      totalAvailableCredit += c.availableCredit;
      if (c.status === "ACTIVE") activeCustomers++;
      if (c.status === "SUSPENDED") suspendedCustomers++;
      
      // Assume 20% of outstanding is overdue for mock purposes
      if (c.currentOutstanding > 0) {
        overdueAmount += c.currentOutstanding * 0.2;
      }
    });

    return {
      totalCustomers: dealerCustomers.length,
      totalCreditLimit,
      totalOutstanding,
      totalAvailableCredit,
      overdueAmount,
      activeCustomers,
      suspendedCustomers,
    };
  }
}

export const creditService = new MockCreditService();
