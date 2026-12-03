import {
  ComplianceDocument,
  ComplianceDocumentFormData,
  ComplianceFilter,
  ComplianceSummaryMetrics,
  ComplianceSortField,
  ComplianceSortDirection,
} from "@/types/compliance";
import { ApiError, apiFetch } from "@/lib/api/client";

export interface IComplianceService {
  getDocuments(
    dealerId: string,
    filter?: ComplianceFilter,
    sortField?: ComplianceSortField,
    sortDirection?: ComplianceSortDirection
  ): Promise<ComplianceDocument[]>;
  getDocumentById(id: string): Promise<ComplianceDocument | null>;
  createDocument(dealerId: string, userId: string, data: ComplianceDocumentFormData): Promise<ComplianceDocument>;
  updateDocument(
    id: string,
    userId: string,
    data: Partial<ComplianceDocumentFormData>,
    createNewVersion?: boolean
  ): Promise<ComplianceDocument>;
  archiveDocument(id: string): Promise<ComplianceDocument>;
  getDocumentVersions(id: string): Promise<ComplianceDocument[]>;
  getSummaryMetrics(dealerId: string, stationId?: string | "ALL"): Promise<ComplianceSummaryMetrics>;
}

export class ApiComplianceService implements IComplianceService {
  async getDocuments(
    dealerId: string,
    filter?: ComplianceFilter,
    sortField?: ComplianceSortField,
    sortDirection?: ComplianceSortDirection
  ): Promise<ComplianceDocument[]> {
    const params = new URLSearchParams({ dealerId });
    if (filter?.stationId && filter.stationId !== "ALL") params.set("stationId", filter.stationId);
    if (filter?.documentType && filter.documentType !== "ALL") params.set("documentType", filter.documentType);
    if (filter?.status && filter.status !== "ALL") params.set("status", filter.status);
    if (filter?.search) params.set("search", filter.search);
    if (sortField) params.set("sortField", sortField);
    if (sortDirection) params.set("sortDirection", sortDirection);
    return apiFetch<ComplianceDocument[]>(`/compliance?${params.toString()}`);
  }

  async getDocumentById(id: string): Promise<ComplianceDocument | null> {
    try {
      return await apiFetch<ComplianceDocument>(`/compliance/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }

  async createDocument(
    dealerId: string,
    userId: string,
    data: ComplianceDocumentFormData
  ): Promise<ComplianceDocument> {
    return apiFetch<ComplianceDocument>("/compliance", {
      method: "POST",
      body: JSON.stringify({ ...data, dealerId, userId }),
    });
  }

  async updateDocument(
    id: string,
    userId: string,
    data: Partial<ComplianceDocumentFormData>,
    createNewVersion: boolean = false
  ): Promise<ComplianceDocument> {
    return apiFetch<ComplianceDocument>(`/compliance/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ ...data, userId, createNewVersion }),
    });
  }

  async archiveDocument(id: string): Promise<ComplianceDocument> {
    return apiFetch<ComplianceDocument>(`/compliance/${encodeURIComponent(id)}/archive`, {
      method: "PATCH",
    });
  }

  async getDocumentVersions(id: string): Promise<ComplianceDocument[]> {
    return apiFetch<ComplianceDocument[]>(`/compliance/${encodeURIComponent(id)}/versions`);
  }

  async getSummaryMetrics(
    dealerId: string,
    stationId?: string | "ALL"
  ): Promise<ComplianceSummaryMetrics> {
    const params = new URLSearchParams({ dealerId });
    if (stationId && stationId !== "ALL") params.set("stationId", stationId);
    return apiFetch<ComplianceSummaryMetrics>(`/compliance/summary?${params.toString()}`);
  }
}

export { ApiComplianceService as MockComplianceService };
export const complianceService = new ApiComplianceService();
