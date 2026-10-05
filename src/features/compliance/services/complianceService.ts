import {
  ComplianceDocument,
  ComplianceDocumentFormData,
  ComplianceFilter,
  ComplianceSummaryMetrics,
  ComplianceSortField,
  ComplianceSortDirection,
} from "@/types/compliance";
import { MOCK_COMPLIANCE_DOCUMENTS } from "@/mocks/compliance/complianceMockData";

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

export class MockComplianceService implements IComplianceService {
  private documents: ComplianceDocument[] = [...MOCK_COMPLIANCE_DOCUMENTS];

  private delay(ms: number = 400) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async getDocuments(
    dealerId: string,
    filter?: ComplianceFilter,
    sortField?: ComplianceSortField,
    sortDirection?: ComplianceSortDirection
  ): Promise<ComplianceDocument[]> {
    await this.delay();
    
    // Auto-update mock statuses based on dates before returning
    this.updateExpirations();

    let filtered = this.documents.filter((d) => d.dealerId === dealerId);

    if (filter) {
      if (filter.stationId && filter.stationId !== "ALL") {
        filtered = filtered.filter((d) => d.stationId === filter.stationId);
      }
      if (filter.documentType && filter.documentType !== "ALL") {
        filtered = filtered.filter((d) => d.documentType === filter.documentType);
      }
      if (filter.status && filter.status !== "ALL") {
        filtered = filtered.filter((d) => d.status === filter.status);
      }
      if (filter.search) {
        const query = filter.search.toLowerCase();
        filtered = filtered.filter(
          (d) =>
            d.title.toLowerCase().includes(query) ||
            (d.documentNumber && d.documentNumber.toLowerCase().includes(query)) ||
            (d.issuingAuthority && d.issuingAuthority.toLowerCase().includes(query))
        );
      }
    }

    // Only return the latest version of a document line (not superseded ones), unless we want all.
    // For simplicity, we just filter out EXPIRED documents if they have a newer version.
    // Actually, it's easier to just return them all and let UI or filter handle it.
    // We will return all matching documents.

    if (sortField) {
      filtered.sort((a, b) => {
        const aVal = a[sortField] || "";
        const bVal = b[sortField] || "";
        if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
        if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
    }

    return [...filtered];
  }

  async getDocumentById(id: string): Promise<ComplianceDocument | null> {
    await this.delay(200);
    const doc = this.documents.find((d) => d.id === id);
    return doc ? { ...doc } : null;
  }

  async createDocument(
    dealerId: string,
    userId: string,
    data: ComplianceDocumentFormData
  ): Promise<ComplianceDocument> {
    await this.delay();

    const newDoc: ComplianceDocument = {
      ...data,
      id: `doc-${Date.now()}`,
      dealerId,
      status: this.calculateStatus(data.expiryDate),
      version: 1,
      uploadedBy: userId,
      uploadedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.documents = [newDoc, ...this.documents];
    return { ...newDoc };
  }

  async updateDocument(
    id: string,
    userId: string,
    data: Partial<ComplianceDocumentFormData>,
    createNewVersion: boolean = false
  ): Promise<ComplianceDocument> {
    await this.delay();
    const index = this.documents.findIndex((d) => d.id === id);
    if (index === -1) throw new Error("Document not found");

    const existing = this.documents[index];

    if (createNewVersion) {
      // Mark existing as archived or expired (depending on dates, we just set ARCHIVED for simplicity)
      this.documents[index] = {
        ...existing,
        status: "ARCHIVED",
        updatedAt: new Date().toISOString(),
      };

      const newDoc: ComplianceDocument = {
        ...existing,
        ...data,
        id: `doc-${Date.now()}`,
        status: this.calculateStatus(data.expiryDate || existing.expiryDate),
        version: existing.version + 1,
        previousVersionId: existing.id,
        uploadedBy: userId, // Assuming new user uploading
        uploadedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.documents = [newDoc, ...this.documents];
      return { ...newDoc };
    } else {
      const updated: ComplianceDocument = {
        ...existing,
        ...data,
        status: this.calculateStatus(data.expiryDate || existing.expiryDate),
        updatedAt: new Date().toISOString(),
      };
      this.documents[index] = updated;
      return { ...updated };
    }
  }

  async archiveDocument(id: string): Promise<ComplianceDocument> {
    await this.delay();
    const index = this.documents.findIndex((d) => d.id === id);
    if (index === -1) throw new Error("Document not found");

    const updated = {
      ...this.documents[index],
      status: "ARCHIVED" as const,
      updatedAt: new Date().toISOString(),
    };
    this.documents[index] = updated;
    return { ...updated };
  }

  async getDocumentVersions(id: string): Promise<ComplianceDocument[]> {
    await this.delay(200);
    const versions: ComplianceDocument[] = [];
    
    let currentId: string | undefined = id;
    
    // Traverse backwards
    while (currentId) {
      const doc = this.documents.find((d) => d.id === currentId);
      if (doc) {
        versions.push({ ...doc });
        currentId = doc.previousVersionId;
      } else {
        break;
      }
    }
    
    // Traverse forwards (find docs that have this one as previous)
    currentId = id;
    while (currentId) {
      // eslint-disable-next-line no-loop-func
      const doc = this.documents.find((d) => d.previousVersionId === currentId);
      if (doc) {
        // Add to beginning since it's newer
        versions.unshift({ ...doc });
        currentId = doc.id;
      } else {
        break;
      }
    }

    // Remove duplicates and sort descending by version
    const uniqueMap = new Map<string, ComplianceDocument>();
    versions.forEach(v => uniqueMap.set(v.id, v));
    
    return Array.from(uniqueMap.values()).sort((a, b) => b.version - a.version);
  }

  async getSummaryMetrics(dealerId: string, stationId?: string | "ALL"): Promise<ComplianceSummaryMetrics> {
    await this.delay(200);
    this.updateExpirations();

    let dealerDocs = this.documents.filter((d) => d.dealerId === dealerId);
    if (stationId && stationId !== "ALL") {
      dealerDocs = dealerDocs.filter((d) => d.stationId === stationId);
    }

    const metrics: ComplianceSummaryMetrics = {
      totalDocuments: dealerDocs.length,
      active: 0,
      expiringSoon: 0,
      expired: 0,
      pendingRenewal: 0,
    };

    dealerDocs.forEach((d) => {
      switch (d.status) {
        case "ACTIVE":
          metrics.active++;
          break;
        case "EXPIRING_SOON":
          metrics.expiringSoon++;
          break;
        case "EXPIRED":
          metrics.expired++;
          break;
        case "PENDING_RENEWAL":
          metrics.pendingRenewal++;
          break;
      }
    });

    return metrics;
  }

  private calculateStatus(expiryDate?: string): ComplianceDocument["status"] {
    if (!expiryDate) return "ACTIVE";
    
    const now = Date.now();
    const expiry = new Date(expiryDate).getTime();
    
    if (expiry < now) return "EXPIRED";
    
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    if (expiry - now <= thirtyDaysMs) return "EXPIRING_SOON";
    
    return "ACTIVE";
  }

  private updateExpirations() {
    this.documents = this.documents.map(doc => {
      if (doc.status === "ARCHIVED") return doc;
      
      const newStatus = this.calculateStatus(doc.expiryDate);
      // Don't override pending renewal if it was manually set
      if (doc.status === "PENDING_RENEWAL" && (newStatus === "ACTIVE" || newStatus === "EXPIRING_SOON")) {
        return doc;
      }
      
      if (doc.status !== newStatus) {
        return { ...doc, status: newStatus };
      }
      return doc;
    });
  }
}

export const complianceService = new MockComplianceService();
