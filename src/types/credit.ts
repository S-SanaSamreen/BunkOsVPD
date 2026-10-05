import { PaymentMethod } from "./sales";

export type CreditCustomerType = "BUSINESS" | "FLEET" | "INDIVIDUAL" | "OTHER";
export type CreditCustomerStatus = "ACTIVE" | "SUSPENDED" | "CLOSED";
export type CreditTransactionType = "CREDIT_SALE" | "PAYMENT" | "ADJUSTMENT";

export interface CreditCustomer {
  id: string;
  dealerId: string;
  customerCode: string;
  customerName: string;
  customerType: CreditCustomerType;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  creditLimit: number;
  currentOutstanding: number;
  availableCredit: number;
  status: CreditCustomerStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreditTransaction {
  id: string;
  dealerId: string;
  stationId?: string;
  customerId: string;
  transactionNumber: string;
  transactionDate: string;
  description?: string;
  fuelType?: string;
  quantity?: number;
  unit?: "Litres" | "KG";
  amount: number;
  transactionType: CreditTransactionType;
  referenceType?: "SALE" | "PAYMENT" | "OTHER";
  referenceId?: string;
  createdBy: string;
  createdAt: string;
}

export interface CreditPayment {
  id: string;
  dealerId: string;
  customerId: string;
  paymentNumber: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface CreditAgingBucket {
  current: number;
  days1To30: number;
  days31To60: number;
  days61To90: number;
  over90: number;
}

export interface CreditSummaryMetrics {
  totalCustomers: number;
  totalCreditLimit: number;
  totalOutstanding: number;
  totalAvailableCredit: number;
  overdueAmount: number;
  activeCustomers: number;
  suspendedCustomers: number;
}

export interface CreditCustomerFormData {
  customerName: string;
  customerCode: string;
  customerType: CreditCustomerType;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  creditLimit: number;
}

export interface CreditPaymentFormData {
  customerId: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

export interface CreditFilter {
  search?: string;
  status?: CreditCustomerStatus | "ALL";
  customerType?: CreditCustomerType | "ALL";
  hasOutstanding?: boolean;
}

export type CreditSortField = "customerName" | "currentOutstanding" | "creditLimit" | "updatedAt";
export type CreditSortDirection = "asc" | "desc";
