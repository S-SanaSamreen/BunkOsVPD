import {
  ComplianceDocument,
  ComplianceDocumentFormData,
  ComplianceFilter,
  ComplianceSummaryMetrics,
  ComplianceSortField,
  ComplianceSortDirection,
} from "@/types/compliance";
import { apiClient, buildQueryString } from "@/lib/api/client";

export interface IComplianceService {
  getDocuments(
    dealerId: string,
    filter?: ComplianceFilter,
    sortField?: ComplianceSortField,
    sortDirection?: ComplianceSortDirection
  ): Promise<ComplianceDocument[]>;
  getDocumentById(id: string): Promise<ComplianceDocument | null>;
  createDocument(
    dealerId: string,
    userId: string,
    data: ComplianceDocumentFormData
  ): Promise<ComplianceDocument>;
  updateDocument(
    id: string,
    userId: string,
    data: Partial<ComplianceDocumentFormData>,
    createNewVersion?: boolean
  ): Promise<ComplianceDocument>;
  archiveDocument(id: string): Promise<ComplianceDocument>;
  getDocumentVersions(id: string): Promise<ComplianceDocument[]>;
  getSummaryMetrics(
    dealerId: string,
    stationId?: string | "ALL"
  ): Promise<ComplianceSummaryMetrics>;
}

export class FastAPIComplianceService implements IComplianceService {
  async getDocuments(
    _dealerId: string,
    filter?: ComplianceFilter,
    sortField?: ComplianceSortField,
    sortDirection: ComplianceSortDirection = "asc"
  ): Promise<ComplianceDocument[]> {
    const rows = await apiClient.get<ComplianceDocument[]>(
      `/compliance/documents${buildQueryString({
        stationId: filter?.stationId,
        documentType: filter?.documentType,
        status: filter?.status,
        search: filter?.search,
      })}`
    );

    if (sortField) {
      const factor = sortDirection === "desc" ? -1 : 1;
      rows.sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        return String(av ?? "").localeCompare(String(bv ?? "")) * factor;
      });
    }
    return rows;
  }

  async getDocumentById(id: string): Promise<ComplianceDocument | null> {
    try {
      return await apiClient.get<ComplianceDocument>(`/compliance/documents/${id}`);
    } catch {
      return null;
    }
  }

  async createDocument(
    _dealerId: string,
    _userId: string,
    data: ComplianceDocumentFormData
  ): Promise<ComplianceDocument> {
    return apiClient.post<ComplianceDocument>("/compliance/documents", data);
  }

  async updateDocument(
    id: string,
    _userId: string,
    data: Partial<ComplianceDocumentFormData>,
    createNewVersion?: boolean
  ): Promise<ComplianceDocument> {
    return apiClient.patch<ComplianceDocument>(`/compliance/documents/${id}`, {
      ...data,
      createNewVersion: Boolean(createNewVersion),
    });
  }

  async archiveDocument(id: string): Promise<ComplianceDocument> {
    return apiClient.post<ComplianceDocument>(`/compliance/documents/${id}/archive`);
  }

  async getDocumentVersions(id: string): Promise<ComplianceDocument[]> {
    return apiClient.get<ComplianceDocument[]>(`/compliance/documents/${id}/versions`);
  }

  async getSummaryMetrics(
    _dealerId: string,
    stationId?: string | "ALL"
  ): Promise<ComplianceSummaryMetrics> {
    return apiClient.get<ComplianceSummaryMetrics>(
      `/compliance/summary${buildQueryString({ stationId })}`
    );
  }
}

export const complianceService: IComplianceService = new FastAPIComplianceService();
