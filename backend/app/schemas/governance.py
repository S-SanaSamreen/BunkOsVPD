from typing import Any, Dict, List, Literal, Optional
from app.schemas.common import BunkOSStatus, CamelModel


# --- Credit ---
CreditCustomerType = Literal["BUSINESS", "FLEET", "INDIVIDUAL", "OTHER"]
CreditCustomerStatus = Literal["ACTIVE", "SUSPENDED", "CLOSED"]
CreditTransactionType = Literal["CREDIT_SALE", "PAYMENT", "ADJUSTMENT"]


class CreditCustomer(CamelModel):
    id: str
    dealerId: str
    customerCode: str
    customerName: str
    customerType: CreditCustomerType
    contactPerson: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postalCode: Optional[str] = None
    creditLimit: float
    currentOutstanding: float
    availableCredit: float
    status: CreditCustomerStatus
    createdAt: str
    updatedAt: str


class CreditCustomerFormData(CamelModel):
    customerName: str
    customerCode: str
    customerType: CreditCustomerType
    contactPerson: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postalCode: Optional[str] = None
    creditLimit: float


class CreditTransaction(CamelModel):
    id: str
    dealerId: str
    stationId: Optional[str] = None
    customerId: str
    transactionNumber: str
    transactionDate: str
    description: Optional[str] = None
    fuelType: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[Literal["Litres", "KG"]] = None
    amount: float
    transactionType: CreditTransactionType
    referenceType: Optional[Literal["SALE", "PAYMENT", "OTHER"]] = None
    referenceId: Optional[str] = None
    createdBy: str
    createdAt: str


class CreditPayment(CamelModel):
    id: str
    dealerId: str
    customerId: str
    paymentNumber: str
    paymentDate: str
    amount: float
    paymentMethod: Literal["CASH", "UPI", "CARD", "OTHER"]
    referenceNumber: Optional[str] = None
    notes: Optional[str] = None
    recordedBy: str
    createdAt: str


class CreditPaymentFormData(CamelModel):
    customerId: str
    paymentDate: str
    amount: float
    paymentMethod: Literal["CASH", "UPI", "CARD", "OTHER"]
    referenceNumber: Optional[str] = None
    notes: Optional[str] = None


class CreditAgingBucket(CamelModel):
    current: float
    days1To30: float
    days31To60: float
    days61To90: float
    over90: float


class CreditSummaryMetrics(CamelModel):
    totalCustomers: int
    totalCreditLimit: float
    totalOutstanding: float
    totalAvailableCredit: float
    overdueAmount: float
    activeCustomers: int
    suspendedCustomers: int


# --- Compliance ---
ComplianceDocumentType = Literal[
    "LICENSE", "CERTIFICATE", "INSURANCE", "INSPECTION", "PERMIT", "SAFETY_DOCUMENT", "OTHER"
]
ComplianceDocumentStatus = Literal[
    "ACTIVE", "EXPIRING_SOON", "EXPIRED", "PENDING_RENEWAL", "ARCHIVED"
]


class ComplianceDocument(CamelModel):
    id: str
    dealerId: str
    stationId: str
    documentType: ComplianceDocumentType
    documentNumber: Optional[str] = None
    title: str
    description: Optional[str] = None
    issuingAuthority: Optional[str] = None
    issueDate: Optional[str] = None
    expiryDate: Optional[str] = None
    renewalDate: Optional[str] = None
    status: ComplianceDocumentStatus
    attachmentName: Optional[str] = None
    attachmentUrl: Optional[str] = None
    version: int
    previousVersionId: Optional[str] = None
    uploadedBy: str
    uploadedAt: str
    updatedAt: str


class ComplianceDocumentFormData(CamelModel):
    stationId: str
    documentType: ComplianceDocumentType
    title: str
    documentNumber: Optional[str] = None
    description: Optional[str] = None
    issuingAuthority: Optional[str] = None
    issueDate: Optional[str] = None
    expiryDate: Optional[str] = None
    renewalDate: Optional[str] = None
    attachmentName: Optional[str] = None
    createNewVersion: Optional[bool] = False


class ComplianceSummaryMetrics(CamelModel):
    totalDocuments: int
    active: int
    expiringSoon: int
    expired: int
    pendingRenewal: int


# --- Maintenance ---
MaintenancePriority = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
MaintenanceStatus = Literal["REPORTED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "VERIFIED", "CLOSED"]
MaintenanceAssetType = Literal["DISPENSER", "NOZZLE", "TANK", "OTHER"]


class MaintenanceRecord(CamelModel):
    id: str
    dealerId: str
    stationId: str
    assetType: MaintenanceAssetType
    assetId: Optional[str] = None
    assetName: Optional[str] = None
    title: str
    description: str
    priority: MaintenancePriority
    status: MaintenanceStatus
    reportedBy: str
    reportedAt: str
    assignedTo: Optional[str] = None
    assignedAt: Optional[str] = None
    startedAt: Optional[str] = None
    completedAt: Optional[str] = None
    verifiedBy: Optional[str] = None
    verifiedAt: Optional[str] = None
    closedAt: Optional[str] = None
    completionNotes: Optional[str] = None
    verificationNotes: Optional[str] = None
    createdAt: str
    updatedAt: str


class MaintenanceCreatePayload(CamelModel):
    stationId: str
    assetType: MaintenanceAssetType = "OTHER"
    assetId: Optional[str] = None
    assetName: Optional[str] = None
    title: str
    description: str
    priority: MaintenancePriority = "MEDIUM"


class MaintenanceSummaryMetrics(CamelModel):
    totalOpen: int
    reported: int
    inProgress: int
    pendingVerification: int
    criticalHigh: int
    completed: int


# --- Audits & Variances ---
AuditSeverity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
AuditEntityType = Literal[
    "SHIFT",
    "METER_READING",
    "FUEL_DISPENSING",
    "SALE",
    "PAYMENT_RECONCILIATION",
    "INVENTORY",
    "FUEL_RECEIPT",
    "CREDIT",
    "COMPLIANCE",
    "MAINTENANCE",
    "USER",
    "STATION",
]
AuditActionType = Literal[
    "CREATED",
    "UPDATED",
    "SUBMITTED",
    "VERIFIED",
    "RETURNED",
    "APPROVED",
    "REJECTED",
    "RESOLVED",
    "CLOSED",
    "STATUS_CHANGED",
]
ReconciliationType = Literal[
    "METER_VARIANCE",
    "SALES_VARIANCE",
    "PAYMENT_VARIANCE",
    "INVENTORY_VARIANCE",
    "FUEL_RECEIPT_VARIANCE",
]
AuditReconciliationStatus = Literal["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]


class AuditLog(CamelModel):
    id: str
    dealerId: str
    stationId: Optional[str] = None
    entityType: AuditEntityType
    entityId: str
    action: AuditActionType
    description: str
    performedBy: str
    performedAt: str
    metadata: Optional[Dict[str, Any]] = None
    severity: AuditSeverity


class ReconciliationRecord(CamelModel):
    id: str
    dealerId: str
    stationId: str
    reconciliationType: ReconciliationType
    referenceType: AuditEntityType
    referenceId: str
    shiftId: Optional[str] = None
    expectedValue: Optional[float] = None
    actualValue: Optional[float] = None
    variance: Optional[float] = None
    unit: Optional[str] = None
    status: AuditReconciliationStatus
    severity: AuditSeverity
    identifiedAt: str
    identifiedBy: str
    reviewedBy: Optional[str] = None
    reviewedAt: Optional[str] = None
    resolutionNotes: Optional[str] = None
    createdAt: str
    updatedAt: str


class AuditSummaryMetrics(CamelModel):
    totalEvents: int
    todayEvents: int
    openReconciliations: int
    underReviewReconciliations: int
    resolvedReconciliations: int
    highCriticalIssues: int


class VarianceManagementItem(CamelModel):
    id: str
    stationId: str
    sourceType: ReconciliationType
    sourceReferenceId: str
    shiftId: Optional[str] = None
    attendantId: Optional[str] = None
    attendantName: Optional[str] = None
    expectedValue: Optional[float] = None
    actualValue: Optional[float] = None
    variance: Optional[float] = None
    unit: Optional[str] = None
    severity: AuditSeverity
    status: AuditReconciliationStatus
    detectedAt: str
    reviewedAt: Optional[str] = None
    resolvedAt: Optional[str] = None
    resolutionNotes: Optional[str] = None


class VarianceMetrics(CamelModel):
    openVariances: int
    underReview: int
    resolved: int
    criticalHighSeverity: int
    meterVariances: int
    inventoryVariances: int


# --- Attendant Verification ---
AttendantVerificationType = Literal[
    "SHIFT", "METER_READING", "FUEL_DISPENSING", "SALES_RECONCILIATION"
]
AttendantVerificationStatus = Literal["PENDING_VERIFICATION", "VERIFIED", "RETURNED"]


class AttendantVerificationItem(CamelModel):
    id: str
    stationId: str
    shiftId: str
    attendantId: str
    attendantName: str
    type: AttendantVerificationType
    submittedAt: str
    status: AttendantVerificationStatus
    summary: str
    referenceId: str
    hasVariance: bool
    varianceSummary: Optional[str] = None
    notes: Optional[str] = None
    availableActions: List[Literal["VERIFY", "RETURN"]]


class VerificationMetrics(CamelModel):
    pendingTotal: int
    meterReadings: int
    fuelDispensing: int
    salesReconciliation: int
    returnedForCorrection: int
    variances: int


# --- Notifications ---
class SystemNotification(CamelModel):
    id: str
    type: str
    title: str
    message: str
    severity: Literal["INFO", "WARNING", "CRITICAL"]
    status: Literal["UNREAD", "READ"]
    createdAt: str
    readAt: Optional[str] = None
    stationId: Optional[str] = None
    recipientRoles: List[str]
    actionUrl: Optional[str] = None


# --- Settings ---
class NotificationPreferences(CamelModel):
    shiftVerification: bool = True
    varianceAlerts: bool = True
    lowStock: bool = True
    deliveryDiscrepancies: bool = True
    creditOverdue: bool = True
    complianceExpiry: bool = True
    maintenanceAlerts: bool = True
    reconciliationPending: bool = True


class UserSettings(CamelModel):
    userId: str
    displayName: str
    email: str
    phone: Optional[str] = None
    role: str
    timezone: str
    language: str
    notificationPreferences: NotificationPreferences


class EditableUserSettings(CamelModel):
    displayName: str
    phone: Optional[str] = None
    timezone: str
    language: str
    notificationPreferences: NotificationPreferences


class OrganizationSettings(CamelModel):
    dealerId: str
    organizationName: str
    contactEmail: Optional[str] = None
    contactPhone: Optional[str] = None
    timezone: str
    defaultDateFormat: str
    defaultCurrency: str


class EditableOrganizationSettings(CamelModel):
    organizationName: str
    contactEmail: Optional[str] = None
    contactPhone: Optional[str] = None
    timezone: str
    defaultDateFormat: str
    defaultCurrency: str


class StationSettings(CamelModel):
    stationId: str
    stationName: str
    stationCode: str
    operatingStatus: Literal["Active", "Inactive", "Maintenance"]
    timezone: str
    contactEmail: Optional[str] = None
    contactPhone: Optional[str] = None


class EditableStationSettings(CamelModel):
    operatingStatus: Literal["Active", "Inactive", "Maintenance"]
    timezone: str
    contactEmail: Optional[str] = None
    contactPhone: Optional[str] = None


# --- Customer Feedback ---
class CustomerSubmission(CamelModel):
    id: str
    type: Literal["complaint", "feedback"]
    stationId: str
    name: str
    phone: str
    message: str
    rating: Optional[int] = None
    submittedAt: str
    status: Literal["new", "reviewed"]


class CustomerSubmissionCreate(CamelModel):
    type: Literal["complaint", "feedback"]
    stationId: str
    name: str
    phone: str
    message: str
    rating: Optional[int] = None


# --- Reports, Analytics, Daily Operations & Dashboards ---
class ReportSummaryMetric(CamelModel):
    id: str
    label: str
    value: Any
    isCurrency: Optional[bool] = False


class ReportColumn(CamelModel):
    key: str
    label: str
    isNumeric: Optional[bool] = False


class ReportDataset(CamelModel):
    columns: List[ReportColumn]
    rows: List[Dict[str, Any]]
    metrics: List[ReportSummaryMetric]


class DashboardMetricTrend(CamelModel):
    value: float
    trend: Literal["up", "down", "neutral"]
    label: Optional[str] = None


class DashboardMetric(CamelModel):
    id: str
    title: str
    value: str
    rawNumericValue: Optional[float] = None
    secondaryValue: Optional[str] = None
    unit: Optional[str] = None
    trend: Optional[DashboardMetricTrend] = None
    badge: Optional[Dict[str, str]] = None
    iconName: Optional[str] = None


class DashboardChartPoint(CamelModel):
    label: str
    value: float
    secondaryValue: Optional[float] = None
    tertiaryValue: Optional[float] = None
    formattedValue: Optional[str] = None
    category: Optional[str] = None


class AnalyticsTrendSeries(CamelModel):
    title: str
    description: Optional[str] = None
    data: List[DashboardChartPoint]
    type: Optional[Literal["area", "bar"]] = "area"
    valuePrefix: Optional[str] = None
    valueSuffix: Optional[str] = None


class AnalyticsDistributionData(CamelModel):
    category: str
    value: float
    color: Optional[str] = None


class AnalyticsMetrics(CamelModel):
    totalSales: float
    totalDispensed: float
    openReconciliations: int
    activeShifts: int


class AnalyticsDashboardData(CamelModel):
    salesTrend: AnalyticsTrendSeries
    dispensingTrend: AnalyticsTrendSeries
    inventoryLevels: List[AnalyticsDistributionData]
    shiftStatusDistribution: List[AnalyticsDistributionData]
    reconciliationStatusDistribution: List[AnalyticsDistributionData]
    paymentDistribution: List[AnalyticsDistributionData]
    creditAging: Optional[List[AnalyticsDistributionData]] = None
    maintenanceStatusDistribution: List[AnalyticsDistributionData]
    metrics: AnalyticsMetrics


class DailyOperationsSummary(CamelModel):
    stationId: str
    date: str
    activeShifts: int
    shiftsPendingVerification: int
    meterReadingsPending: int
    salesPendingReconciliation: int
    inventoryAlerts: int
    deliveryDiscrepancies: int
    openVariances: int
    maintenanceIssues: int
    complianceAlerts: int


class OperationalTask(CamelModel):
    id: str
    category: Literal[
        "SHIFT", "METER", "SALES", "INVENTORY", "DELIVERY", "MAINTENANCE", "COMPLIANCE", "AUDIT"
    ]
    title: str
    description: str
    severity: Literal["INFO", "WARNING", "CRITICAL"]
    status: Literal["PENDING", "RESOLVED"]
    relatedEntityId: Optional[str] = None
    relatedRoute: str
    createdAt: str


class OperationalActivity(CamelModel):
    id: str
    category: Literal[
        "SHIFT", "METER", "SALES", "INVENTORY", "DELIVERY", "MAINTENANCE", "COMPLIANCE", "AUDIT"
    ]
    description: str
    timestamp: str
    status: Literal["SUCCESS", "PENDING", "FAILED"]
    relatedEntityId: Optional[str] = None
    relatedRoute: Optional[str] = None


class DailyWorkReportHistorySaveRequest(CamelModel):
    reportType: str
    reportTypeLabel: str
    fromDate: str
    toDate: str
    totalDays: int
    bunkId: str
    bunkCode: str
    bunkName: str
    totalRevenue: float
    netSummary: float
    compiledReport: Dict[str, Any]


class DailyWorkReportHistoryRecord(CamelModel):
    reportId: str
    reportType: str
    reportTypeLabel: str
    fromDate: str
    toDate: str
    totalDays: int
    bunkId: str
    bunkCode: str
    bunkName: str
    generatedDate: str
    generatedBy: str
    totalRevenue: float
    netSummary: float
    compiledReport: Dict[str, Any]
