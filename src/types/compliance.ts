export type ComplianceDocumentType =
  | "LICENSE"
  | "CERTIFICATE"
  | "INSURANCE"
  | "INSPECTION"
  | "PERMIT"
  | "SAFETY_DOCUMENT"
  | "OTHER";

export type ComplianceDocumentStatus =
  | "ACTIVE"
  | "EXPIRING_SOON"
  | "EXPIRED"
  | "PENDING_RENEWAL"
  | "ARCHIVED";

export interface ComplianceDocument {
  id: string;
  dealerId: string;
  stationId: string;
  documentType: ComplianceDocumentType;
  documentNumber?: string;
  title: string;
  description?: string;
  issuingAuthority?: string;
  issueDate?: string;
  expiryDate?: string;
  renewalDate?: string;
  status: ComplianceDocumentStatus;
  attachmentName?: string;
  attachmentUrl?: string; // Mock only
  version: number;
  previousVersionId?: string;
  uploadedBy: string;
  uploadedAt: string;
  updatedAt: string;
}

export interface ComplianceDocumentFormData {
  stationId: string;
  documentType: ComplianceDocumentType;
  title: string;
  documentNumber?: string;
  description?: string;
  issuingAuthority?: string;
  issueDate?: string;
  expiryDate?: string;
  renewalDate?: string;
  attachmentName?: string;
}

export interface ComplianceSummaryMetrics {
  totalDocuments: number;
  active: number;
  expiringSoon: number;
  expired: number;
  pendingRenewal: number;
}

export interface ComplianceFilter {
  stationId?: string | "ALL";
  documentType?: ComplianceDocumentType | "ALL";
  status?: ComplianceDocumentStatus | "ALL";
  search?: string;
}

export type ComplianceSortField =
  | "title"
  | "documentType"
  | "issueDate"
  | "expiryDate"
  | "status"
  | "uploadedAt";

export type ComplianceSortDirection = "asc" | "desc";
