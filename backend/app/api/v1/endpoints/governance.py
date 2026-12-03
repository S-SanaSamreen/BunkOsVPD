from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import BusinessValidationError
from app.permissions.rbac import AuthenticatedContext, get_current_user, require_roles
from app.schemas.governance import (
    AnalyticsDashboardData,
    AttendantVerificationItem,
    AuditLog,
    AuditSummaryMetrics,
    ComplianceDocument,
    ComplianceDocumentFormData,
    ComplianceSummaryMetrics,
    CreditAgingBucket,
    CreditCustomer,
    CreditCustomerFormData,
    CreditPayment,
    CreditPaymentFormData,
    CreditSummaryMetrics,
    CreditTransaction,
    CustomerSubmission,
    CustomerSubmissionCreate,
    DailyWorkReportHistoryRecord,
    DailyWorkReportHistorySaveRequest,
    EditableOrganizationSettings,
    EditableStationSettings,
    EditableUserSettings,
    MaintenanceCreatePayload,
    MaintenanceRecord,
    MaintenanceSummaryMetrics,
    OrganizationSettings,
    ReconciliationRecord,
    ReportDataset,
    StationSettings,
    SystemNotification,
    UserSettings,
    VarianceManagementItem,
    VarianceMetrics,
    VerificationMetrics,
)
from app.services.dashboard_service import DashboardService
from app.services.governance_service import GovernanceService

router = APIRouter(tags=["Governance, Reports & Dashboards"])


# --- Credit ---
@router.get("/credit/summary", response_model=CreditSummaryMetrics)
def get_credit_summary(
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_credit_summary(db, user)


@router.get("/credit/customers", response_model=List[CreditCustomer])
def list_credit_customers(
    search: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    customerType: Optional[str] = None,
    hasOutstanding: Optional[bool] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_credit_customers(
        db, user, search=search, status=status_q, customer_type=customerType, has_outstanding=hasOutstanding
    )


@router.post("/credit/customers", response_model=CreditCustomer, status_code=status.HTTP_201_CREATED)
def create_credit_customer(
    payload: CreditCustomerFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.create_credit_customer(db, user, payload)


@router.get("/credit/customers/{customer_id}", response_model=CreditCustomer)
def get_credit_customer(
    customer_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_credit_customer(db, user, customer_id)


@router.patch("/credit/customers/{customer_id}", response_model=CreditCustomer)
def update_credit_customer(
    customer_id: str,
    payload: dict,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.update_credit_customer(db, user, customer_id, payload)


@router.get("/credit/transactions", response_model=List[CreditTransaction])
def list_credit_transactions(
    customerId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_credit_transactions(db, user, customer_id=customerId)


@router.get("/credit/payments", response_model=List[CreditPayment])
def list_credit_payments(
    customerId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_credit_payments(db, user, customer_id=customerId)


@router.post("/credit/payments", response_model=CreditPayment, status_code=status.HTTP_201_CREATED)
def record_credit_payment(
    payload: CreditPaymentFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.record_credit_payment(db, user, payload)


@router.get("/credit/customers/{customer_id}/aging", response_model=CreditAgingBucket)
def get_credit_aging(
    customer_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_credit_aging(db, user, customer_id)


# --- Compliance ---
@router.get("/compliance/summary", response_model=ComplianceSummaryMetrics)
def get_compliance_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_compliance_summary(db, user, station_id=stationId)


@router.get("/compliance/documents", response_model=List[ComplianceDocument])
def list_compliance_documents(
    stationId: Optional[str] = None,
    documentType: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_compliance(
        db, user, station_id=stationId, document_type=documentType, status=status_q, search=search
    )


@router.post("/compliance/documents", response_model=ComplianceDocument, status_code=status.HTTP_201_CREATED)
def create_compliance_document(
    payload: ComplianceDocumentFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.create_compliance(db, user, payload)


@router.post("/compliance/documents/upload", response_model=ComplianceDocument, status_code=status.HTTP_201_CREATED)
async def upload_compliance_document(
    stationId: str = Form(...),
    documentType: str = Form(...),
    title: str = Form(...),
    documentNumber: Optional[str] = Form(default=None),
    expiryDate: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    payload = ComplianceDocumentFormData(
        stationId=stationId,
        documentType=documentType,  # type: ignore[arg-type]
        title=title,
        documentNumber=documentNumber,
        expiryDate=expiryDate,
        attachmentName=file.filename if file else None,
    )
    return GovernanceService.create_compliance(db, user, payload)


@router.patch("/compliance/documents/{doc_id}", response_model=ComplianceDocument)
def update_compliance_document(
    doc_id: str,
    payload: ComplianceDocumentFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.update_compliance(db, user, doc_id, payload)


@router.get("/compliance/documents/{doc_id}", response_model=ComplianceDocument)
def get_compliance_document(
    doc_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_compliance_document(db, user, doc_id)


@router.get("/compliance/documents/{doc_id}/versions", response_model=List[ComplianceDocument])
def get_compliance_document_versions(
    doc_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_compliance_versions(db, user, doc_id)


@router.post("/compliance/documents/{doc_id}/archive", response_model=ComplianceDocument)
def archive_compliance_document(
    doc_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.archive_compliance(db, user, doc_id)


# --- Maintenance ---
@router.get("/maintenance/summary", response_model=MaintenanceSummaryMetrics)
def get_maintenance_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_maintenance_summary(db, user, station_id=stationId)


@router.get("/maintenance", response_model=List[MaintenanceRecord])
def list_maintenance(
    stationId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = None,
    assetType: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_maintenance(
        db, user, station_id=stationId, status=status_q, priority=priority, asset_type=assetType, search=search
    )


@router.post("/maintenance", response_model=MaintenanceRecord, status_code=status.HTTP_201_CREATED)
def create_maintenance(
    payload: MaintenanceCreatePayload,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.create_maintenance(db, user, payload)


@router.get("/maintenance/{record_id}", response_model=MaintenanceRecord)
def get_maintenance_record(
    record_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_maintenance_record(db, user, record_id)


@router.post("/maintenance/{record_id}/{action}", response_model=MaintenanceRecord)
def transition_maintenance(
    record_id: str,
    action: str,
    payload: Optional[dict] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    action_map = {
        "assign": "ASSIGNED",
        "start": "IN_PROGRESS",
        "complete": "COMPLETED",
        "verify": "VERIFIED",
        "return": "IN_PROGRESS",
        "close": "CLOSED",
    }
    if action not in action_map:
        raise BusinessValidationError(
            f"Unsupported maintenance action '{action}'.", field="action"
        )
    body = payload or {}
    return GovernanceService.transition_maintenance(
        db,
        user,
        record_id,
        action_map[action],
        assigned_to=body.get("assignedTo"),
        notes=body.get("notes") or body.get("completionNotes") or body.get("verificationNotes"),
    )


# --- Audits & Variances ---
@router.get("/audits/summary", response_model=AuditSummaryMetrics)
def get_audit_summary(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_audit_summary(db, user, station_id=stationId)


@router.get("/audits/logs", response_model=List[AuditLog])
def list_audit_logs(
    stationId: Optional[str] = None,
    entityType: Optional[str] = None,
    action: Optional[str] = None,
    severity: Optional[str] = None,
    search: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_audit_logs(
        db, user, station_id=stationId, entity_type=entityType, action=action, severity=severity, search=search
    )


@router.get("/audits/logs/{log_id}", response_model=AuditLog)
def get_audit_log(
    log_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_audit_log(db, user, log_id)


@router.get("/audits/reconciliations", response_model=List[ReconciliationRecord])
def list_audit_reconciliations(
    stationId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    reconciliationType: Optional[str] = None,
    severity: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_reconciliation_records(
        db, user, station_id=stationId, status=status_q, reconciliation_type=reconciliationType, severity=severity
    )


@router.get("/audits/reconciliations/{record_id}", response_model=ReconciliationRecord)
def get_audit_reconciliation(
    record_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_audit_reconciliation(db, user, record_id)


@router.post("/audits/reconciliations/{record_id}/{action}", response_model=ReconciliationRecord)
def action_audit_reconciliation(
    record_id: str,
    action: str,
    payload: Optional[dict] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    action_map = {"review": "UNDER_REVIEW", "resolve": "RESOLVED", "dismiss": "DISMISSED"}
    if action not in action_map:
        raise BusinessValidationError(
            f"Unsupported reconciliation action '{action}'.", field="action"
        )
    return GovernanceService.transition_reconciliation_record(
        db, user, record_id, action_map[action], notes=(payload or {}).get("notes")
    )


@router.get("/variances/metrics", response_model=VarianceMetrics)
def get_variance_metrics(
    stationId: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_variance_metrics(db, user, stationId)


@router.get("/variances", response_model=List[VarianceManagementItem])
def list_variances(
    stationId: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_variances(db, user, stationId)


@router.get("/variances/{record_id}", response_model=VarianceManagementItem)
def get_variance_item(
    record_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_variance_item(db, user, record_id)


@router.post("/variances/{record_id}/{action}")
def action_variance(
    record_id: str,
    action: str,
    payload: Optional[dict] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    action_map = {"start-review": "UNDER_REVIEW", "resolve": "RESOLVED", "dismiss": "DISMISSED"}
    if action not in action_map:
        raise BusinessValidationError(
            f"Unsupported variance action '{action}'.", field="action"
        )
    body = payload or {}
    return GovernanceService.transition_reconciliation_record(
        db,
        user,
        record_id,
        action_map[action],
        notes=body.get("resolutionNotes") or body.get("reason"),
    )


# --- Attendant Verification ---
@router.get("/verification-queue/metrics", response_model=VerificationMetrics)
def get_verification_metrics(
    stationId: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_verification_metrics(db, user, stationId)


@router.get("/verification-queue", response_model=List[AttendantVerificationItem])
def list_verification_queue(
    stationId: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_verification_queue(db, user, stationId)


@router.get("/verification-queue/{item_id}", response_model=AttendantVerificationItem)
def get_verification_item(
    item_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_verification_item(db, user, item_id)


@router.post("/verification-queue/{item_id}/{action}", response_model=AttendantVerificationItem)
def action_verification_item(
    item_id: str,
    action: str,
    payload: Optional[dict] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    if action not in ("verify", "return"):
        raise BusinessValidationError(
            f"Unsupported verification action '{action}'.", field="action"
        )
    target = "VERIFIED" if action == "verify" else "RETURNED"
    body = payload or {}
    return GovernanceService.action_verification_item(
        db, user, item_id, target, notes=body.get("notes") or body.get("reason")
    )


# --- Notifications & Settings ---
@router.get("/notifications/unread-count")
def get_unread_notifications_count(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    unread = GovernanceService.list_notifications(db, user, station_id=stationId, status="UNREAD")
    return {"count": len(unread)}


@router.get("/notifications", response_model=List[SystemNotification])
def list_notifications(
    stationId: Optional[str] = None,
    status_q: Optional[str] = Query(default=None, alias="status"),
    severity: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_notifications(
        db, user, station_id=stationId, status=status_q, severity=severity
    )


@router.get("/notifications/{notification_id}", response_model=SystemNotification)
def get_notification(
    notification_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_notification(db, user, notification_id)


@router.patch("/notifications/read-all")
def mark_all_notifications_read(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    count = GovernanceService.mark_all_notifications_read(db, user, station_id=stationId)
    return {"updatedCount": count}


@router.patch("/notifications/{notification_id}/read", response_model=SystemNotification)
def mark_notification_read(
    notification_id: str,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.mark_notification_read(db, user, notification_id)


@router.get("/settings/user", response_model=UserSettings)
def get_user_settings(
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_user_settings(db, user)


@router.patch("/settings/user", response_model=UserSettings)
def update_user_settings(
    payload: EditableUserSettings,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.update_user_settings(db, user, payload)


@router.get("/settings/organization", response_model=OrganizationSettings)
def get_org_settings(
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_org_settings(db, user)


@router.patch("/settings/organization", response_model=OrganizationSettings)
def update_org_settings(
    payload: EditableOrganizationSettings,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.update_org_settings(db, user, payload)


@router.get("/settings/station/{station_id}", response_model=StationSettings)
def get_station_settings(
    station_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_station_settings(db, user, station_id)


@router.patch("/settings/station/{station_id}", response_model=StationSettings)
def update_station_settings(
    station_id: str,
    payload: EditableStationSettings,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.update_station_settings(db, user, station_id, payload)


# --- Customer Feedback (Public QR Submit + Manager Review) ---
@router.post("/feedback/submissions", response_model=CustomerSubmission, status_code=status.HTTP_201_CREATED)
def submit_customer_feedback(
    payload: CustomerSubmissionCreate,
    db: Session = Depends(get_db),
):
    return GovernanceService.create_customer_submission(db, payload)


@router.get("/feedback/submissions", response_model=List[CustomerSubmission])
def list_customer_feedback(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_customer_submissions(db, user, station_id=stationId)


@router.patch("/feedback/submissions/{submission_id}/review", response_model=CustomerSubmission)
def mark_customer_feedback_reviewed(
    submission_id: str,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.mark_submission_reviewed(db, user, submission_id)


# --- Daily Work Reports History ---
@router.get("/daily-work-reports/history", response_model=List[DailyWorkReportHistoryRecord])
def list_daily_work_report_history(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.list_daily_work_report_history(db, user, station_id=stationId)


@router.post("/daily-work-reports/history", response_model=DailyWorkReportHistoryRecord, status_code=status.HTTP_201_CREATED)
def save_daily_work_report_history(
    payload: DailyWorkReportHistorySaveRequest,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.save_daily_work_report_history(db, user, payload)


# --- Reports, Analytics, Daily Operations & Role Dashboards ---
@router.get("/reports/{category}", response_model=ReportDataset)
def get_report(
    category: str,
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_report_dataset(db, user, category, station_id=stationId)


@router.get("/analytics", response_model=AnalyticsDashboardData)
def get_analytics(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_analytics(db, user, station_id=stationId)


@router.get("/manager/daily-operations")
def get_daily_operations(
    stationId: str,
    date: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return GovernanceService.get_daily_operations(db, user, stationId, target_date=date)


@router.get("/dashboard/dealer")
def get_dealer_dashboard(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return DashboardService.get_dealer_dashboard(db, user, station_id=stationId)


@router.get("/dashboard/manager")
def get_manager_dashboard(
    stationId: Optional[str] = None,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return DashboardService.get_manager_dashboard(db, user, station_id=stationId)


@router.get("/dashboard/attendant")
def get_attendant_dashboard(
    user: AuthenticatedContext = Depends(require_roles("PUMP_OPERATOR", "STATION_MANAGER", "DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return DashboardService.get_attendant_dashboard(db, user)
