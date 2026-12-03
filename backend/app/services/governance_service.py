import uuid
from datetime import date, datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from app.core.exceptions import BusinessValidationError, ConflictError, NotFoundError
from app.models.core import Organization, Station, UserProfile
from app.models.governance import (
    AttendantVerificationModel,
    AuditLogModel,
    ComplianceDocumentModel,
    CreditCustomerModel,
    CreditPaymentModel,
    CreditTransactionModel,
    CustomerSubmissionModel,
    DailyWorkReportHistoryModel,
    MaintenanceRecordModel,
    ReconciliationRecordModel,
    SystemNotificationModel,
    UserSettingsModel,
)
from app.models.operations import (
    FuelDispensingRecordModel,
    FuelInventoryModel,
    FuelReceiptModel,
    LubricantSaleEntryModel,
    MeterReadingModel,
    PaymentReconciliationModel,
    SaleRecordModel,
    ShiftModel,
)
from app.permissions.rbac import AuthenticatedContext, get_allowed_station_ids, verify_station_access
from app.schemas.governance import (
    AnalyticsDashboardData,
    AnalyticsDistributionData,
    AnalyticsMetrics,
    AnalyticsTrendSeries,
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
    DailyOperationsSummary,
    DailyWorkReportHistoryRecord,
    DailyWorkReportHistorySaveRequest,
    DashboardChartPoint,
    EditableOrganizationSettings,
    EditableStationSettings,
    EditableUserSettings,
    MaintenanceCreatePayload,
    MaintenanceRecord,
    MaintenanceSummaryMetrics,
    NotificationPreferences,
    OperationalActivity,
    OperationalTask,
    OrganizationSettings,
    ReconciliationRecord,
    ReportColumn,
    ReportDataset,
    ReportSummaryMetric,
    StationSettings,
    SystemNotification,
    UserSettings,
    VarianceManagementItem,
    VarianceMetrics,
    VerificationMetrics,
)
from app.utils.helpers import round2, today_iso, utc_now_iso


def _compute_compliance_status(expiry_date: Optional[str], current_status: str) -> str:
    if current_status in ("PENDING_RENEWAL", "ARCHIVED"):
        return current_status
    if not expiry_date:
        return "ACTIVE"
    try:
        exp = date.fromisoformat(expiry_date[:10])
        days_left = (exp - date.today()).days
        if days_left < 0:
            return "EXPIRED"
        if days_left <= 30:
            return "EXPIRING_SOON"
        return "ACTIVE"
    except ValueError:
        return current_status


class GovernanceService:
    # ------------------------------------------------------------------
    # CREDIT / FLEET KHATA
    # ------------------------------------------------------------------
    @staticmethod
    def _to_customer(c: CreditCustomerModel) -> CreditCustomer:
        limit = float(c.credit_limit)
        out = float(c.current_outstanding)
        return CreditCustomer(
            id=c.id,
            dealerId=c.organization_id,
            customerCode=c.customer_code,
            customerName=c.customer_name,
            customerType=c.customer_type,  # type: ignore[arg-type]
            contactPerson=c.contact_person,
            phone=c.phone,
            email=c.email,
            address=c.address,
            city=c.city,
            state=c.state,
            postalCode=c.postal_code,
            creditLimit=limit,
            currentOutstanding=out,
            availableCredit=round2(max(0.0, limit - out)),
            status=c.status,  # type: ignore[arg-type]
            createdAt=c.created_at,
            updatedAt=c.updated_at,
        )

    @staticmethod
    def list_credit_customers(
        db: Session,
        user: AuthenticatedContext,
        search: Optional[str] = None,
        status: Optional[str] = None,
        customer_type: Optional[str] = None,
        has_outstanding: Optional[bool] = None,
    ) -> list[CreditCustomer]:
        q = db.query(CreditCustomerModel)
        if user.plane != "CONTROL":
            q = q.filter(CreditCustomerModel.organization_id == user.organization_id)
        if status and status != "ALL":
            q = q.filter(CreditCustomerModel.status == status)
        if customer_type and customer_type != "ALL":
            q = q.filter(CreditCustomerModel.customer_type == customer_type)
        items = [GovernanceService._to_customer(c) for c in q.order_by(CreditCustomerModel.customer_name.asc()).all()]
        if has_outstanding:
            items = [i for i in items if i.currentOutstanding > 0]
        if search:
            s = search.lower()
            items = [i for i in items if s in i.customerName.lower() or s in i.customerCode.lower()]
        return items

    @staticmethod
    def get_credit_customer(
        db: Session, user: AuthenticatedContext, customer_id: str
    ) -> CreditCustomer:
        q = db.query(CreditCustomerModel).filter(CreditCustomerModel.id == customer_id)
        if user.plane != "CONTROL":
            q = q.filter(CreditCustomerModel.organization_id == user.organization_id)
        c = q.first()
        if not c:
            raise NotFoundError("Credit customer not found.")
        return GovernanceService._to_customer(c)

    @staticmethod
    def create_credit_customer(
        db: Session, user: AuthenticatedContext, data: CreditCustomerFormData
    ) -> CreditCustomer:
        org_id = user.organization_id or "dealer-01"
        code = data.customerCode.strip().upper()
        if (
            db.query(CreditCustomerModel)
            .filter(CreditCustomerModel.organization_id == org_id, CreditCustomerModel.customer_code == code)
            .first()
        ):
            raise ConflictError(f"Customer code '{code}' already exists.", field="customerCode")
        now = utc_now_iso()
        c = CreditCustomerModel(
            id=f"cust-{uuid.uuid4().hex[:8]}",
            organization_id=org_id,
            customer_code=code,
            customer_name=data.customerName.strip(),
            customer_type=data.customerType,
            contact_person=data.contactPerson,
            phone=data.phone,
            email=data.email,
            address=data.address,
            city=data.city,
            state=data.state,
            postal_code=data.postalCode,
            credit_limit=round2(data.creditLimit),
            current_outstanding=0.0,
            status="ACTIVE",
            created_at=now,
            updated_at=now,
        )
        db.add(c)
        db.commit()
        db.refresh(c)
        return GovernanceService._to_customer(c)

    @staticmethod
    def update_credit_customer(
        db: Session, user: AuthenticatedContext, customer_id: str, data: dict
    ) -> CreditCustomer:
        q = db.query(CreditCustomerModel).filter(CreditCustomerModel.id == customer_id)
        if user.plane != "CONTROL":
            q = q.filter(CreditCustomerModel.organization_id == user.organization_id)
        c = q.first()
        if not c:
            raise NotFoundError("Credit customer not found.")
        mapping = {
            "customerName": "customer_name",
            "customerType": "customer_type",
            "contactPerson": "contact_person",
            "phone": "phone",
            "email": "email",
            "address": "address",
            "city": "city",
            "state": "state",
            "postalCode": "postal_code",
            "creditLimit": "credit_limit",
            "status": "status",
        }
        for k, col in mapping.items():
            if k in data and data[k] is not None:
                setattr(c, col, data[k])
        c.updated_at = utc_now_iso()
        db.commit()
        db.refresh(c)
        return GovernanceService._to_customer(c)

    @staticmethod
    def list_credit_transactions(
        db: Session, user: AuthenticatedContext, customer_id: Optional[str] = None
    ) -> list[CreditTransaction]:
        q = db.query(CreditTransactionModel)
        if user.plane != "CONTROL":
            q = q.filter(CreditTransactionModel.organization_id == user.organization_id)
        if customer_id:
            q = q.filter(CreditTransactionModel.customer_id == customer_id)
        rows = q.order_by(CreditTransactionModel.transaction_date.desc()).all()
        return [
            CreditTransaction(
                id=r.id,
                dealerId=r.organization_id,
                stationId=r.station_id,
                customerId=r.customer_id,
                transactionNumber=r.transaction_number,
                transactionDate=r.transaction_date,
                description=r.description,
                fuelType=r.fuel_type,
                quantity=float(r.quantity) if r.quantity is not None else None,
                unit=r.unit,  # type: ignore[arg-type]
                amount=float(r.amount),
                transactionType=r.transaction_type,  # type: ignore[arg-type]
                referenceType=r.reference_type,  # type: ignore[arg-type]
                referenceId=r.reference_id,
                createdBy=r.created_by,
                createdAt=r.created_at,
            )
            for r in rows
        ]

    @staticmethod
    def list_credit_payments(
        db: Session, user: AuthenticatedContext, customer_id: Optional[str] = None
    ) -> list[CreditPayment]:
        q = db.query(CreditPaymentModel)
        if user.plane != "CONTROL":
            q = q.filter(CreditPaymentModel.organization_id == user.organization_id)
        if customer_id:
            q = q.filter(CreditPaymentModel.customer_id == customer_id)
        rows = q.order_by(CreditPaymentModel.payment_date.desc()).all()
        return [
            CreditPayment(
                id=r.id,
                dealerId=r.organization_id,
                customerId=r.customer_id,
                paymentNumber=r.payment_number,
                paymentDate=r.payment_date,
                amount=float(r.amount),
                paymentMethod=r.payment_method,  # type: ignore[arg-type]
                referenceNumber=r.reference_number,
                notes=r.notes,
                recordedBy=r.recorded_by,
                createdAt=r.created_at,
            )
            for r in rows
        ]

    @staticmethod
    def record_credit_payment(
        db: Session, user: AuthenticatedContext, data: CreditPaymentFormData
    ) -> CreditPayment:
        if data.amount <= 0:
            raise BusinessValidationError("Payment amount must be positive.", field="amount")
        q = db.query(CreditCustomerModel).filter(CreditCustomerModel.id == data.customerId)
        if user.plane != "CONTROL":
            q = q.filter(CreditCustomerModel.organization_id == user.organization_id)
        cust = q.first()
        if not cust:
            raise NotFoundError("Credit customer not found.")

        now = utc_now_iso()
        pay_id = f"cpay-{uuid.uuid4().hex[:8]}"
        pay_num = f"PAY-{uuid.uuid4().hex[:6].upper()}"
        amt = round2(data.amount)

        pay = CreditPaymentModel(
            id=pay_id,
            organization_id=cust.organization_id,
            customer_id=cust.id,
            payment_number=pay_num,
            payment_date=data.paymentDate,
            amount=amt,
            payment_method=data.paymentMethod,
            reference_number=data.referenceNumber,
            notes=data.notes,
            recorded_by=user.user_id,
            created_at=now,
        )
        db.add(pay)
        db.add(
            CreditTransactionModel(
                id=f"ctx-{uuid.uuid4().hex[:8]}",
                organization_id=cust.organization_id,
                customer_id=cust.id,
                transaction_number=pay_num,
                transaction_date=data.paymentDate,
                description=f"Payment received ({data.paymentMethod})",
                amount=-amt,
                transaction_type="PAYMENT",
                reference_type="PAYMENT",
                reference_id=pay_id,
                created_by=user.user_id,
                created_at=now,
            )
        )
        cust.current_outstanding = round2(max(0.0, float(cust.current_outstanding) - amt))
        cust.updated_at = now
        db.commit()
        db.refresh(pay)
        return CreditPayment(
            id=pay.id,
            dealerId=pay.organization_id,
            customerId=pay.customer_id,
            paymentNumber=pay.payment_number,
            paymentDate=pay.payment_date,
            amount=float(pay.amount),
            paymentMethod=pay.payment_method,  # type: ignore[arg-type]
            referenceNumber=pay.reference_number,
            notes=pay.notes,
            recordedBy=pay.recorded_by,
            createdAt=pay.created_at,
        )

    @staticmethod
    def get_credit_aging(
        db: Session, user: AuthenticatedContext, customer_id: str
    ) -> CreditAgingBucket:
        cust = db.query(CreditCustomerModel).filter(CreditCustomerModel.id == customer_id).first()
        if not cust or (user.plane != "CONTROL" and cust.organization_id != user.organization_id):
            raise NotFoundError("Credit customer not found.")
        txs = (
            db.query(CreditTransactionModel)
            .filter(
                CreditTransactionModel.customer_id == customer_id,
                CreditTransactionModel.transaction_type == "CREDIT_SALE",
            )
            .all()
        )
        outstanding = float(cust.current_outstanding)
        if outstanding <= 0 or not txs:
            return CreditAgingBucket(current=outstanding, days1To30=0, days31To60=0, days61To90=0, over90=0)

        buckets = {"current": 0.0, "1_30": 0.0, "31_60": 0.0, "61_90": 0.0, "over90": 0.0}
        today = date.today()
        for t in txs:
            try:
                age = (today - date.fromisoformat(t.transaction_date[:10])).days
            except ValueError:
                age = 0
            amt = float(t.amount)
            if age <= 0:
                buckets["current"] += amt
            elif age <= 30:
                buckets["1_30"] += amt
            elif age <= 60:
                buckets["31_60"] += amt
            elif age <= 90:
                buckets["61_90"] += amt
            else:
                buckets["over90"] += amt
        total = sum(buckets.values()) or 1.0
        scale = outstanding / total
        return CreditAgingBucket(
            current=round2(buckets["current"] * scale),
            days1To30=round2(buckets["1_30"] * scale),
            days31To60=round2(buckets["31_60"] * scale),
            days61To90=round2(buckets["61_90"] * scale),
            over90=round2(buckets["over90"] * scale),
        )

    @staticmethod
    def get_credit_summary(db: Session, user: AuthenticatedContext) -> CreditSummaryMetrics:
        custs = GovernanceService.list_credit_customers(db, user)
        return CreditSummaryMetrics(
            totalCustomers=len(custs),
            totalCreditLimit=round2(sum(c.creditLimit for c in custs)),
            totalOutstanding=round2(sum(c.currentOutstanding for c in custs)),
            totalAvailableCredit=round2(sum(c.availableCredit for c in custs)),
            overdueAmount=round2(sum(c.currentOutstanding for c in custs if c.status == "SUSPENDED")),
            activeCustomers=sum(1 for c in custs if c.status == "ACTIVE"),
            suspendedCustomers=sum(1 for c in custs if c.status == "SUSPENDED"),
        )

    # ------------------------------------------------------------------
    # COMPLIANCE DOCUMENTS
    # ------------------------------------------------------------------
    @staticmethod
    def _to_compliance(r: ComplianceDocumentModel) -> ComplianceDocument:
        return ComplianceDocument(
            id=r.id,
            dealerId=r.organization_id,
            stationId=r.station_id,
            documentType=r.document_type,  # type: ignore[arg-type]
            documentNumber=r.document_number,
            title=r.title,
            description=r.description,
            issuingAuthority=r.issuing_authority,
            issueDate=r.issue_date,
            expiryDate=r.expiry_date,
            renewalDate=r.renewal_date,
            status=_compute_compliance_status(r.expiry_date, r.status),  # type: ignore[arg-type]
            attachmentName=r.attachment_name,
            attachmentUrl=r.attachment_url,
            version=r.version,
            previousVersionId=r.previous_version_id,
            uploadedBy=r.uploaded_by,
            uploadedAt=r.uploaded_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_compliance(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        document_type: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[ComplianceDocument]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(ComplianceDocumentModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(ComplianceDocumentModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(ComplianceDocumentModel.station_id.in_(allowed))
        if document_type and document_type != "ALL":
            q = q.filter(ComplianceDocumentModel.document_type == document_type)
        items = [GovernanceService._to_compliance(r) for r in q.order_by(ComplianceDocumentModel.uploaded_at.desc()).all()]
        if status and status != "ALL":
            items = [i for i in items if i.status == status]
        if search:
            s = search.lower()
            items = [
                i
                for i in items
                if s in i.title.lower() or (i.documentNumber and s in i.documentNumber.lower())
            ]
        return items

    @staticmethod
    def create_compliance(
        db: Session, user: AuthenticatedContext, data: ComplianceDocumentFormData
    ) -> ComplianceDocument:
        verify_station_access(user, data.stationId, db)
        st = db.query(Station).filter(Station.id == data.stationId).first()
        if not st:
            raise NotFoundError("Station not found.")
        now = utc_now_iso()
        doc = ComplianceDocumentModel(
            id=f"comp-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id,
            station_id=data.stationId,
            document_type=data.documentType,
            document_number=data.documentNumber,
            title=data.title.strip(),
            description=data.description,
            issuing_authority=data.issuingAuthority,
            issue_date=data.issueDate,
            expiry_date=data.expiryDate,
            renewal_date=data.renewalDate,
            status=_compute_compliance_status(data.expiryDate, "ACTIVE"),
            attachment_name=data.attachmentName,
            version=1,
            uploaded_by=user.user_id,
            uploaded_at=now,
            updated_at=now,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return GovernanceService._to_compliance(doc)

    @staticmethod
    def update_compliance(
        db: Session, user: AuthenticatedContext, doc_id: str, data: ComplianceDocumentFormData
    ) -> ComplianceDocument:
        doc = db.query(ComplianceDocumentModel).filter(ComplianceDocumentModel.id == doc_id).first()
        if not doc:
            raise NotFoundError("Compliance document not found.")
        verify_station_access(user, doc.station_id, db)
        now = utc_now_iso()
        if data.createNewVersion:
            doc.status = "ARCHIVED"
            doc.updated_at = now
            new_doc = ComplianceDocumentModel(
                id=f"comp-{uuid.uuid4().hex[:8]}",
                organization_id=doc.organization_id,
                station_id=data.stationId or doc.station_id,
                document_type=data.documentType,
                document_number=data.documentNumber,
                title=data.title.strip(),
                description=data.description,
                issuing_authority=data.issuingAuthority,
                issue_date=data.issueDate,
                expiry_date=data.expiryDate,
                renewal_date=data.renewalDate,
                status=_compute_compliance_status(data.expiryDate, "ACTIVE"),
                attachment_name=data.attachmentName or doc.attachment_name,
                version=doc.version + 1,
                previous_version_id=doc.id,
                uploaded_by=user.user_id,
                uploaded_at=now,
                updated_at=now,
            )
            db.add(new_doc)
            db.commit()
            db.refresh(new_doc)
            return GovernanceService._to_compliance(new_doc)

        doc.document_type = data.documentType
        doc.document_number = data.documentNumber
        doc.title = data.title.strip()
        doc.description = data.description
        doc.issuing_authority = data.issuingAuthority
        doc.issue_date = data.issueDate
        doc.expiry_date = data.expiryDate
        doc.renewal_date = data.renewalDate
        if data.attachmentName:
            doc.attachment_name = data.attachmentName
        doc.status = _compute_compliance_status(data.expiryDate, doc.status)
        doc.updated_at = now
        db.commit()
        db.refresh(doc)
        return GovernanceService._to_compliance(doc)

    @staticmethod
    def archive_compliance(
        db: Session, user: AuthenticatedContext, doc_id: str
    ) -> ComplianceDocument:
        doc = db.query(ComplianceDocumentModel).filter(ComplianceDocumentModel.id == doc_id).first()
        if not doc:
            raise NotFoundError("Compliance document not found.")
        verify_station_access(user, doc.station_id, db)
        doc.status = "ARCHIVED"
        doc.updated_at = utc_now_iso()
        db.commit()
        db.refresh(doc)
        return GovernanceService._to_compliance(doc)

    @staticmethod
    def get_compliance_document(
        db: Session, user: AuthenticatedContext, doc_id: str
    ) -> ComplianceDocument:
        doc = db.query(ComplianceDocumentModel).filter(ComplianceDocumentModel.id == doc_id).first()
        if not doc:
            raise NotFoundError("Compliance document not found.")
        verify_station_access(user, doc.station_id, db)
        return GovernanceService._to_compliance(doc)

    @staticmethod
    def get_compliance_versions(
        db: Session, user: AuthenticatedContext, doc_id: str
    ) -> list[ComplianceDocument]:
        current = db.query(ComplianceDocumentModel).filter(ComplianceDocumentModel.id == doc_id).first()
        if not current:
            raise NotFoundError("Compliance document not found.")
        verify_station_access(user, current.station_id, db)
        all_docs = (
            db.query(ComplianceDocumentModel)
            .filter(ComplianceDocumentModel.station_id == current.station_id)
            .all()
        )
        by_id = {d.id: d for d in all_docs}
        # Walk backwards through previous_version_id and collect forward descendants too
        chain_ids = {current.id}
        cursor = current
        while cursor and cursor.previous_version_id and cursor.previous_version_id in by_id:
            prev_id = cursor.previous_version_id
            if prev_id in chain_ids:
                break
            chain_ids.add(prev_id)
            cursor = by_id[prev_id]
        changed = True
        while changed:
            changed = False
            for d in all_docs:
                if d.previous_version_id in chain_ids and d.id not in chain_ids:
                    chain_ids.add(d.id)
                    changed = True
        versions = [GovernanceService._to_compliance(by_id[i]) for i in chain_ids]
        versions.sort(key=lambda d: d.version, reverse=True)
        return versions

    @staticmethod
    def get_compliance_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> ComplianceSummaryMetrics:
        docs = [
            d
            for d in GovernanceService.list_compliance(db, user, station_id=station_id)
            if d.status != "ARCHIVED"
        ]
        return ComplianceSummaryMetrics(
            totalDocuments=len(docs),
            active=sum(1 for d in docs if d.status == "ACTIVE"),
            expiringSoon=sum(1 for d in docs if d.status == "EXPIRING_SOON"),
            expired=sum(1 for d in docs if d.status == "EXPIRED"),
            pendingRenewal=sum(1 for d in docs if d.status == "PENDING_RENEWAL"),
        )

    # ------------------------------------------------------------------
    # MAINTENANCE
    # ------------------------------------------------------------------
    @staticmethod
    def _to_maintenance(r: MaintenanceRecordModel) -> MaintenanceRecord:
        return MaintenanceRecord(
            id=r.id,
            dealerId=r.organization_id,
            stationId=r.station_id,
            assetType=r.asset_type,  # type: ignore[arg-type]
            assetId=r.asset_id,
            assetName=r.asset_name,
            title=r.title,
            description=r.description,
            priority=r.priority,  # type: ignore[arg-type]
            status=r.status,  # type: ignore[arg-type]
            reportedBy=r.reported_by,
            reportedAt=r.reported_at,
            assignedTo=r.assigned_to,
            assignedAt=r.assigned_at,
            startedAt=r.started_at,
            completedAt=r.completed_at,
            verifiedBy=r.verified_by,
            verifiedAt=r.verified_at,
            closedAt=r.closed_at,
            completionNotes=r.completion_notes,
            verificationNotes=r.verification_notes,
            createdAt=r.created_at,
            updatedAt=r.updated_at,
        )

    @staticmethod
    def list_maintenance(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        asset_type: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[MaintenanceRecord]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(MaintenanceRecordModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(MaintenanceRecordModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(MaintenanceRecordModel.station_id.in_(allowed))
        if status and status != "ALL":
            q = q.filter(MaintenanceRecordModel.status == status)
        if priority and priority != "ALL":
            q = q.filter(MaintenanceRecordModel.priority == priority)
        if asset_type and asset_type != "ALL":
            q = q.filter(MaintenanceRecordModel.asset_type == asset_type)
        rows = q.order_by(MaintenanceRecordModel.reported_at.desc()).all()
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.title.lower() or s in r.description.lower()]
        return [GovernanceService._to_maintenance(r) for r in rows]

    @staticmethod
    def get_maintenance_record(
        db: Session, user: AuthenticatedContext, record_id: str
    ) -> MaintenanceRecord:
        rec = db.query(MaintenanceRecordModel).filter(MaintenanceRecordModel.id == record_id).first()
        if not rec:
            raise NotFoundError("Maintenance ticket not found.")
        verify_station_access(user, rec.station_id, db)
        return GovernanceService._to_maintenance(rec)

    @staticmethod
    def create_maintenance(
        db: Session, user: AuthenticatedContext, data: MaintenanceCreatePayload
    ) -> MaintenanceRecord:
        verify_station_access(user, data.stationId, db)
        st = db.query(Station).filter(Station.id == data.stationId).first()
        if not st:
            raise NotFoundError("Station not found.")
        now = utc_now_iso()
        rec = MaintenanceRecordModel(
            id=f"mnt-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id,
            station_id=data.stationId,
            asset_type=data.assetType,
            asset_id=data.assetId,
            asset_name=data.assetName,
            title=data.title.strip(),
            description=data.description.strip(),
            priority=data.priority,
            status="REPORTED",
            reported_by=user.user_id,
            reported_at=now,
            created_at=now,
            updated_at=now,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return GovernanceService._to_maintenance(rec)

    @staticmethod
    def transition_maintenance(
        db: Session,
        user: AuthenticatedContext,
        record_id: str,
        target_status: str,
        assigned_to: Optional[str] = None,
        notes: Optional[str] = None,
    ) -> MaintenanceRecord:
        rec = db.query(MaintenanceRecordModel).filter(MaintenanceRecordModel.id == record_id).first()
        if not rec:
            raise NotFoundError("Maintenance ticket not found.")
        verify_station_access(user, rec.station_id, db)

        valid_prev = {
            "ASSIGNED": ("REPORTED",),
            "IN_PROGRESS": ("ASSIGNED", "COMPLETED"),
            "COMPLETED": ("IN_PROGRESS",),
            "VERIFIED": ("COMPLETED",),
            "CLOSED": ("VERIFIED",),
        }
        if rec.status not in valid_prev.get(target_status, ()):
            raise BusinessValidationError(
                f"Cannot transition maintenance ticket from '{rec.status}' to '{target_status}'."
            )

        now = utc_now_iso()
        rec.status = target_status
        rec.updated_at = now
        if target_status == "ASSIGNED":
            rec.assigned_to = assigned_to or "Maintenance Team"
            rec.assigned_at = now
        elif target_status == "IN_PROGRESS":
            rec.started_at = rec.started_at or now
            if notes:
                rec.verification_notes = notes
        elif target_status == "COMPLETED":
            rec.completed_at = now
            rec.completion_notes = notes
        elif target_status == "VERIFIED":
            rec.verified_by = user.user_id
            rec.verified_at = now
            rec.verification_notes = notes
        elif target_status == "CLOSED":
            rec.closed_at = now

        db.commit()
        db.refresh(rec)
        return GovernanceService._to_maintenance(rec)

    @staticmethod
    def get_maintenance_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> MaintenanceSummaryMetrics:
        rows = GovernanceService.list_maintenance(db, user, station_id=station_id)
        return MaintenanceSummaryMetrics(
            totalOpen=sum(1 for r in rows if r.status != "CLOSED"),
            reported=sum(1 for r in rows if r.status == "REPORTED"),
            inProgress=sum(1 for r in rows if r.status in ("ASSIGNED", "IN_PROGRESS")),
            pendingVerification=sum(1 for r in rows if r.status == "COMPLETED"),
            criticalHigh=sum(1 for r in rows if r.priority in ("HIGH", "CRITICAL") and r.status != "CLOSED"),
            completed=sum(1 for r in rows if r.status in ("VERIFIED", "CLOSED")),
        )

    # ------------------------------------------------------------------
    # AUDITS, RECONCILIATIONS & VARIANCE MANAGEMENT
    # ------------------------------------------------------------------
    @staticmethod
    def list_audit_logs(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        entity_type: Optional[str] = None,
        action: Optional[str] = None,
        severity: Optional[str] = None,
        search: Optional[str] = None,
    ) -> list[AuditLog]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(AuditLogModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(AuditLogModel.station_id == station_id)
        elif allowed is not None:
            q = q.filter(
                (AuditLogModel.organization_id == user.organization_id)
                & ((AuditLogModel.station_id.is_(None)) | (AuditLogModel.station_id.in_(allowed)))
            )
        if entity_type and entity_type != "ALL":
            q = q.filter(AuditLogModel.entity_type == entity_type)
        if action and action != "ALL":
            q = q.filter(AuditLogModel.action == action)
        if severity and severity != "ALL":
            q = q.filter(AuditLogModel.severity == severity)
        rows = q.order_by(AuditLogModel.performed_at.desc()).all()
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.description.lower() or s in r.entity_id.lower()]
        return [
            AuditLog(
                id=r.id,
                dealerId=r.organization_id,
                stationId=r.station_id,
                entityType=r.entity_type,  # type: ignore[arg-type]
                entityId=r.entity_id,
                action=r.action,  # type: ignore[arg-type]
                description=r.description,
                performedBy=r.performed_by,
                performedAt=r.performed_at,
                metadata=r.meta,
                severity=r.severity,  # type: ignore[arg-type]
            )
            for r in rows
        ]

    @staticmethod
    def get_audit_log(
        db: Session, user: AuthenticatedContext, log_id: str
    ) -> AuditLog:
        r = db.query(AuditLogModel).filter(AuditLogModel.id == log_id).first()
        if not r:
            raise NotFoundError("Audit log not found.")
        if r.station_id:
            verify_station_access(user, r.station_id, db)
        elif user.plane != "CONTROL" and r.organization_id != user.organization_id:
            raise NotFoundError("Audit log not found.")
        return AuditLog(
            id=r.id,
            dealerId=r.organization_id,
            stationId=r.station_id,
            entityType=r.entity_type,  # type: ignore[arg-type]
            entityId=r.entity_id,
            action=r.action,  # type: ignore[arg-type]
            description=r.description,
            performedBy=r.performed_by,
            performedAt=r.performed_at,
            metadata=r.meta,
            severity=r.severity,  # type: ignore[arg-type]
        )

    @staticmethod
    def list_reconciliation_records(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        status: Optional[str] = None,
        reconciliation_type: Optional[str] = None,
        severity: Optional[str] = None,
    ) -> list[ReconciliationRecord]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(ReconciliationRecordModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(ReconciliationRecordModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(ReconciliationRecordModel.station_id.in_(allowed))
        if status and status != "ALL":
            q = q.filter(ReconciliationRecordModel.status == status)
        if reconciliation_type and reconciliation_type != "ALL":
            q = q.filter(ReconciliationRecordModel.reconciliation_type == reconciliation_type)
        if severity and severity != "ALL":
            q = q.filter(ReconciliationRecordModel.severity == severity)
        rows = q.order_by(ReconciliationRecordModel.identified_at.desc()).all()
        return [
            ReconciliationRecord(
                id=r.id,
                dealerId=r.organization_id,
                stationId=r.station_id,
                reconciliationType=r.reconciliation_type,  # type: ignore[arg-type]
                referenceType=r.reference_type,  # type: ignore[arg-type]
                referenceId=r.reference_id,
                shiftId=r.shift_id,
                expectedValue=float(r.expected_value) if r.expected_value is not None else None,
                actualValue=float(r.actual_value) if r.actual_value is not None else None,
                variance=float(r.variance) if r.variance is not None else None,
                unit=r.unit,
                status=r.status,  # type: ignore[arg-type]
                severity=r.severity,  # type: ignore[arg-type]
                identifiedAt=r.identified_at,
                identifiedBy=r.identified_by,
                reviewedBy=r.reviewed_by,
                reviewedAt=r.reviewed_at,
                resolutionNotes=r.resolution_notes,
                createdAt=r.created_at,
                updatedAt=r.updated_at,
            )
            for r in rows
        ]

    @staticmethod
    def transition_reconciliation_record(
        db: Session,
        user: AuthenticatedContext,
        record_id: str,
        target_status: str,
        notes: Optional[str] = None,
    ) -> ReconciliationRecord:
        rec = db.query(ReconciliationRecordModel).filter(ReconciliationRecordModel.id == record_id).first()
        if not rec:
            raise NotFoundError("Reconciliation record not found.")
        verify_station_access(user, rec.station_id, db)

        now = utc_now_iso()
        rec.status = target_status
        rec.reviewed_by = user.full_name
        rec.reviewed_at = now
        if target_status == "RESOLVED":
            rec.resolved_at = now
        if notes:
            rec.resolution_notes = notes
        rec.updated_at = now

        db.add(
            AuditLogModel(
                id=f"aud-{uuid.uuid4().hex[:8]}",
                organization_id=rec.organization_id,
                station_id=rec.station_id,
                entity_type=rec.reference_type,
                entity_id=rec.reference_id,
                action="RESOLVED" if target_status == "RESOLVED" else "STATUS_CHANGED",
                description=f"Variance {rec.id} transitioned to {target_status}. {notes or ''}".strip(),
                performed_by=user.full_name,
                performed_at=now,
                severity=rec.severity,
            )
        )
        db.commit()
        return [r for r in GovernanceService.list_reconciliation_records(db, user, rec.station_id) if r.id == rec.id][0]

    @staticmethod
    def get_audit_summary(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> AuditSummaryMetrics:
        logs = GovernanceService.list_audit_logs(db, user, station_id=station_id)
        recs = GovernanceService.list_reconciliation_records(db, user, station_id=station_id)
        today = today_iso()
        return AuditSummaryMetrics(
            totalEvents=len(logs),
            todayEvents=sum(1 for l in logs if l.performedAt.startswith(today)),
            openReconciliations=sum(1 for r in recs if r.status == "OPEN"),
            underReviewReconciliations=sum(1 for r in recs if r.status == "UNDER_REVIEW"),
            resolvedReconciliations=sum(1 for r in recs if r.status == "RESOLVED"),
            highCriticalIssues=sum(1 for r in recs if r.severity in ("HIGH", "CRITICAL") and r.status in ("OPEN", "UNDER_REVIEW")),
        )

    @staticmethod
    def get_audit_reconciliation(
        db: Session, user: AuthenticatedContext, record_id: str
    ) -> ReconciliationRecord:
        rec = db.query(ReconciliationRecordModel).filter(ReconciliationRecordModel.id == record_id).first()
        if not rec:
            raise NotFoundError("Reconciliation record not found.")
        verify_station_access(user, rec.station_id, db)
        return [r for r in GovernanceService.list_reconciliation_records(db, user, rec.station_id) if r.id == rec.id][0]

    @staticmethod
    def list_variances(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> list[VarianceManagementItem]:
        verify_station_access(user, station_id, db)
        rows = (
            db.query(ReconciliationRecordModel)
            .filter(ReconciliationRecordModel.station_id == station_id)
            .order_by(ReconciliationRecordModel.identified_at.desc())
            .all()
        )
        return [
            VarianceManagementItem(
                id=r.id,
                stationId=r.station_id,
                sourceType=r.reconciliation_type,  # type: ignore[arg-type]
                sourceReferenceId=r.reference_id,
                shiftId=r.shift_id,
                attendantId=r.attendant_id,
                attendantName=r.attendant_name,
                expectedValue=float(r.expected_value) if r.expected_value is not None else None,
                actualValue=float(r.actual_value) if r.actual_value is not None else None,
                variance=float(r.variance) if r.variance is not None else None,
                unit=r.unit,
                severity=r.severity,  # type: ignore[arg-type]
                status=r.status,  # type: ignore[arg-type]
                detectedAt=r.identified_at,
                reviewedAt=r.reviewed_at,
                resolvedAt=r.resolved_at,
                resolutionNotes=r.resolution_notes,
            )
            for r in rows
        ]

    @staticmethod
    def get_variance_item(
        db: Session, user: AuthenticatedContext, record_id: str
    ) -> VarianceManagementItem:
        rec = db.query(ReconciliationRecordModel).filter(ReconciliationRecordModel.id == record_id).first()
        if not rec:
            raise NotFoundError("Variance item not found.")
        verify_station_access(user, rec.station_id, db)
        return [v for v in GovernanceService.list_variances(db, user, rec.station_id) if v.id == rec.id][0]

    @staticmethod
    def get_variance_metrics(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> VarianceMetrics:
        items = GovernanceService.list_variances(db, user, station_id)
        return VarianceMetrics(
            openVariances=sum(1 for i in items if i.status == "OPEN"),
            underReview=sum(1 for i in items if i.status == "UNDER_REVIEW"),
            resolved=sum(1 for i in items if i.status == "RESOLVED"),
            criticalHighSeverity=sum(1 for i in items if i.severity in ("HIGH", "CRITICAL") and i.status != "RESOLVED"),
            meterVariances=sum(1 for i in items if i.sourceType == "METER_VARIANCE"),
            inventoryVariances=sum(1 for i in items if i.sourceType == "INVENTORY_VARIANCE"),
        )

    # ------------------------------------------------------------------
    # ATTENDANT VERIFICATION QUEUE
    # ------------------------------------------------------------------
    @staticmethod
    def list_verification_queue(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> list[AttendantVerificationItem]:
        verify_station_access(user, station_id, db)
        rows = (
            db.query(AttendantVerificationModel)
            .filter(AttendantVerificationModel.station_id == station_id)
            .order_by(AttendantVerificationModel.submitted_at.desc())
            .all()
        )
        return [
            AttendantVerificationItem(
                id=r.id,
                stationId=r.station_id,
                shiftId=r.shift_id,
                attendantId=r.attendant_id,
                attendantName=r.attendant_name,
                type=r.type,  # type: ignore[arg-type]
                submittedAt=r.submitted_at,
                status=r.status,  # type: ignore[arg-type]
                summary=r.summary,
                referenceId=r.reference_id,
                hasVariance=r.has_variance,
                varianceSummary=r.variance_summary,
                notes=r.notes,
                availableActions=["VERIFY", "RETURN"] if r.status == "PENDING_VERIFICATION" else [],
            )
            for r in rows
        ]

    @staticmethod
    def action_verification_item(
        db: Session,
        user: AuthenticatedContext,
        item_id: str,
        target_status: str,
        notes: Optional[str] = None,
    ) -> AttendantVerificationItem:
        item = (
            db.query(AttendantVerificationModel)
            .filter(AttendantVerificationModel.id == item_id)
            .first()
        )
        if not item:
            raise NotFoundError("Verification item not found.")
        verify_station_access(user, item.station_id, db)
        item.status = target_status
        if notes is not None:
            item.notes = notes
        db.commit()
        return [i for i in GovernanceService.list_verification_queue(db, user, item.station_id) if i.id == item.id][0]

    @staticmethod
    def get_verification_item(
        db: Session, user: AuthenticatedContext, item_id: str
    ) -> AttendantVerificationItem:
        item = (
            db.query(AttendantVerificationModel)
            .filter(AttendantVerificationModel.id == item_id)
            .first()
        )
        if not item:
            raise NotFoundError("Verification item not found.")
        verify_station_access(user, item.station_id, db)
        return [i for i in GovernanceService.list_verification_queue(db, user, item.station_id) if i.id == item.id][0]

    @staticmethod
    def get_verification_metrics(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> VerificationMetrics:
        items = GovernanceService.list_verification_queue(db, user, station_id)
        pending = [i for i in items if i.status == "PENDING_VERIFICATION"]
        return VerificationMetrics(
            pendingTotal=len(pending),
            meterReadings=sum(1 for i in pending if i.type == "METER_READING"),
            fuelDispensing=sum(1 for i in pending if i.type == "FUEL_DISPENSING"),
            salesReconciliation=sum(1 for i in pending if i.type == "SALES_RECONCILIATION"),
            returnedForCorrection=sum(1 for i in items if i.status == "RETURNED"),
            variances=sum(1 for i in pending if i.hasVariance),
        )

    # ------------------------------------------------------------------
    # NOTIFICATIONS & SETTINGS
    # ------------------------------------------------------------------
    @staticmethod
    def list_notifications(
        db: Session,
        user: AuthenticatedContext,
        station_id: Optional[str] = None,
        status: Optional[str] = None,
        severity: Optional[str] = None,
    ) -> list[SystemNotification]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(SystemNotificationModel)
        if user.plane != "CONTROL":
            q = q.filter(SystemNotificationModel.organization_id == user.organization_id)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(
                (SystemNotificationModel.station_id == station_id)
                | (SystemNotificationModel.station_id.is_(None))
            )
        elif allowed is not None:
            q = q.filter(
                (SystemNotificationModel.station_id.in_(allowed))
                | (SystemNotificationModel.station_id.is_(None))
            )
        if status and status != "ALL":
            q = q.filter(SystemNotificationModel.status == status)
        if severity and severity != "ALL":
            q = q.filter(SystemNotificationModel.severity == severity)
        rows = q.order_by(SystemNotificationModel.created_at.desc()).all()
        return [
            SystemNotification(
                id=r.id,
                type=r.type,
                title=r.title,
                message=r.message,
                severity=r.severity,  # type: ignore[arg-type]
                status=r.status,  # type: ignore[arg-type]
                createdAt=r.created_at,
                readAt=r.read_at,
                stationId=r.station_id,
                recipientRoles=r.recipient_roles or [],
                actionUrl=r.action_url,
            )
            for r in rows
        ]

    @staticmethod
    def get_notification(
        db: Session, user: AuthenticatedContext, notif_id: str
    ) -> SystemNotification:
        n = db.query(SystemNotificationModel).filter(SystemNotificationModel.id == notif_id).first()
        if not n or (user.plane != "CONTROL" and n.organization_id != user.organization_id):
            raise NotFoundError("Notification not found.")
        if n.station_id:
            verify_station_access(user, n.station_id, db)
        return SystemNotification(
            id=n.id,
            type=n.type,
            title=n.title,
            message=n.message,
            severity=n.severity,  # type: ignore[arg-type]
            status=n.status,  # type: ignore[arg-type]
            createdAt=n.created_at,
            readAt=n.read_at,
            stationId=n.station_id,
            recipientRoles=n.recipient_roles or [],
            actionUrl=n.action_url,
        )

    @staticmethod
    def mark_notification_read(
        db: Session, user: AuthenticatedContext, notif_id: str
    ) -> SystemNotification:
        n = db.query(SystemNotificationModel).filter(SystemNotificationModel.id == notif_id).first()
        if not n or (user.plane != "CONTROL" and n.organization_id != user.organization_id):
            raise NotFoundError("Notification not found.")
        n.status = "READ"
        n.read_at = utc_now_iso()
        db.commit()
        db.refresh(n)
        return SystemNotification(
            id=n.id,
            type=n.type,
            title=n.title,
            message=n.message,
            severity=n.severity,  # type: ignore[arg-type]
            status=n.status,  # type: ignore[arg-type]
            createdAt=n.created_at,
            readAt=n.read_at,
            stationId=n.station_id,
            recipientRoles=n.recipient_roles or [],
            actionUrl=n.action_url,
        )

    @staticmethod
    def mark_all_notifications_read(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> int:
        items = GovernanceService.list_notifications(db, user, station_id=station_id, status="UNREAD")
        ids = [i.id for i in items]
        if not ids:
            return 0
        now = utc_now_iso()
        rows = db.query(SystemNotificationModel).filter(SystemNotificationModel.id.in_(ids)).all()
        for r in rows:
            r.status = "READ"
            r.read_at = now
        db.commit()
        return len(rows)

    @staticmethod
    def get_user_settings(db: Session, user: AuthenticatedContext) -> UserSettings:
        row = db.query(UserSettingsModel).filter(UserSettingsModel.user_id == user.user_id).first()
        prefs = NotificationPreferences(**(row.notification_preferences or {})) if row else NotificationPreferences()
        return UserSettings(
            userId=user.user_id,
            displayName=user.full_name,
            email=user.email,
            phone=user.phone,
            role=user.role,
            timezone=row.timezone if row else "Asia/Kolkata",
            language=row.language if row else "en-IN",
            notificationPreferences=prefs,
        )

    @staticmethod
    def update_user_settings(
        db: Session, user: AuthenticatedContext, data: EditableUserSettings
    ) -> UserSettings:
        profile = db.query(UserProfile).filter(UserProfile.id == user.user_id).first()
        if profile:
            profile.full_name = data.displayName.strip()
            profile.phone = data.phone
            profile.updated_at = utc_now_iso()
        row = db.query(UserSettingsModel).filter(UserSettingsModel.user_id == user.user_id).first()
        if row:
            row.timezone = data.timezone
            row.language = data.language
            row.notification_preferences = data.notificationPreferences.model_dump()
        else:
            db.add(
                UserSettingsModel(
                    user_id=user.user_id,
                    timezone=data.timezone,
                    language=data.language,
                    notification_preferences=data.notificationPreferences.model_dump(),
                )
            )
        db.commit()
        return GovernanceService.get_user_settings(db, user)

    @staticmethod
    def get_org_settings(db: Session, user: AuthenticatedContext) -> OrganizationSettings:
        org = db.query(Organization).filter(Organization.id == user.organization_id).first()
        if not org:
            raise NotFoundError("Organization not found.")
        return OrganizationSettings(
            dealerId=org.id,
            organizationName=org.name,
            contactEmail=org.email,
            contactPhone=org.phone,
            timezone=org.timezone,
            defaultDateFormat=org.default_date_format,
            defaultCurrency=org.default_currency,
        )

    @staticmethod
    def update_org_settings(
        db: Session, user: AuthenticatedContext, data: EditableOrganizationSettings
    ) -> OrganizationSettings:
        org = db.query(Organization).filter(Organization.id == user.organization_id).first()
        if not org:
            raise NotFoundError("Organization not found.")
        org.name = data.organizationName.strip()
        if data.contactEmail:
            org.email = data.contactEmail
        if data.contactPhone:
            org.phone = data.contactPhone
        org.timezone = data.timezone
        org.default_date_format = data.defaultDateFormat
        org.default_currency = data.defaultCurrency
        org.last_activity_at = utc_now_iso()
        db.commit()
        return GovernanceService.get_org_settings(db, user)

    @staticmethod
    def get_station_settings(
        db: Session, user: AuthenticatedContext, station_id: str
    ) -> StationSettings:
        verify_station_access(user, station_id, db)
        st = db.query(Station).filter(Station.id == station_id).first()
        if not st:
            raise NotFoundError("Station not found.")
        op_status = (
            "Maintenance"
            if st.operating_status == "Maintenance"
            else ("Active" if st.status == "Active" else "Inactive")
        )
        return StationSettings(
            stationId=st.id,
            stationName=st.name,
            stationCode=st.code,
            operatingStatus=op_status,  # type: ignore[arg-type]
            timezone=st.timezone,
            contactEmail=st.email,
            contactPhone=st.phone,
        )

    @staticmethod
    def update_station_settings(
        db: Session, user: AuthenticatedContext, station_id: str, data: EditableStationSettings
    ) -> StationSettings:
        verify_station_access(user, station_id, db)
        st = db.query(Station).filter(Station.id == station_id).first()
        if not st:
            raise NotFoundError("Station not found.")
        if data.operatingStatus == "Maintenance":
            st.operating_status = "Maintenance"
            st.status = "Active"
        elif data.operatingStatus == "Inactive":
            st.operating_status = "Closed"
            st.status = "Inactive"
        else:
            st.operating_status = "Open"
            st.status = "Active"
        st.timezone = data.timezone
        st.email = data.contactEmail
        if data.contactPhone:
            st.phone = data.contactPhone
        st.updated_at = utc_now_iso()
        db.commit()
        return GovernanceService.get_station_settings(db, user, station_id)

    # ------------------------------------------------------------------
    # CUSTOMER FEEDBACK / QR SUBMISSIONS
    # ------------------------------------------------------------------
    @staticmethod
    def create_customer_submission(
        db: Session, data: CustomerSubmissionCreate
    ) -> CustomerSubmission:
        st = db.query(Station).filter(Station.id == data.stationId).first()
        now = utc_now_iso()
        row = CustomerSubmissionModel(
            id=f"sub-{uuid.uuid4().hex[:8]}",
            organization_id=st.organization_id if st else None,
            station_id=data.stationId,
            type=data.type,
            name=data.name.strip(),
            phone=data.phone.strip(),
            message=data.message.strip(),
            rating=data.rating,
            submitted_at=now,
            status="new",
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return CustomerSubmission(
            id=row.id,
            type=row.type,  # type: ignore[arg-type]
            stationId=row.station_id,
            name=row.name,
            phone=row.phone,
            message=row.message,
            rating=row.rating,
            submittedAt=row.submitted_at,
            status=row.status,  # type: ignore[arg-type]
        )

    @staticmethod
    def list_customer_submissions(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> list[CustomerSubmission]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(CustomerSubmissionModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(CustomerSubmissionModel.station_id == station_id)
        elif allowed is not None:
            q = q.filter(CustomerSubmissionModel.station_id.in_(allowed))
        rows = q.order_by(CustomerSubmissionModel.submitted_at.desc()).all()
        return [
            CustomerSubmission(
                id=r.id,
                type=r.type,  # type: ignore[arg-type]
                stationId=r.station_id,
                name=r.name,
                phone=r.phone,
                message=r.message,
                rating=r.rating,
                submittedAt=r.submitted_at,
                status=r.status,  # type: ignore[arg-type]
            )
            for r in rows
        ]

    @staticmethod
    def mark_submission_reviewed(
        db: Session, user: AuthenticatedContext, submission_id: str
    ) -> CustomerSubmission:
        row = (
            db.query(CustomerSubmissionModel)
            .filter(CustomerSubmissionModel.id == submission_id)
            .first()
        )
        if not row:
            raise NotFoundError("Submission not found.")
        if row.organization_id and user.plane != "CONTROL" and row.organization_id != user.organization_id:
            raise NotFoundError("Submission not found.")
        row.status = "reviewed"
        db.commit()
        db.refresh(row)
        return CustomerSubmission(
            id=row.id,
            type=row.type,  # type: ignore[arg-type]
            stationId=row.station_id,
            name=row.name,
            phone=row.phone,
            message=row.message,
            rating=row.rating,
            submittedAt=row.submitted_at,
            status=row.status,  # type: ignore[arg-type]
        )

    # ------------------------------------------------------------------
    # DAILY WORK REPORTS HISTORY
    # ------------------------------------------------------------------
    @staticmethod
    def list_daily_work_report_history(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> list[DailyWorkReportHistoryRecord]:
        allowed = get_allowed_station_ids(user, db)
        q = db.query(DailyWorkReportHistoryModel)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            q = q.filter(DailyWorkReportHistoryModel.station_id == station_id)
        elif allowed is not None:
            if not allowed:
                return []
            q = q.filter(DailyWorkReportHistoryModel.station_id.in_(allowed))
        rows = q.order_by(DailyWorkReportHistoryModel.generated_date.desc()).all()
        return [
            DailyWorkReportHistoryRecord(
                reportId=r.id,
                reportType=r.report_type,
                reportTypeLabel=r.report_type_label,
                fromDate=r.from_date,
                toDate=r.to_date,
                totalDays=r.total_days,
                bunkId=r.station_id,
                bunkCode=r.bunk_code,
                bunkName=r.bunk_name,
                generatedDate=r.generated_date,
                generatedBy=r.generated_by,
                totalRevenue=float(r.total_revenue),
                netSummary=float(r.net_summary),
                compiledReport=r.compiled_report,
            )
            for r in rows
        ]

    @staticmethod
    def save_daily_work_report_history(
        db: Session, user: AuthenticatedContext, payload: DailyWorkReportHistorySaveRequest
    ) -> DailyWorkReportHistoryRecord:
        verify_station_access(user, payload.bunkId, db)
        st = db.query(Station).filter(Station.id == payload.bunkId).first()
        if not st:
            raise NotFoundError("Station not found.")
        now = utc_now_iso()
        seq = db.query(DailyWorkReportHistoryModel).count() + 1
        rpt_id = f"RPT-{today_iso().replace('-', '')}-{seq:03d}"
        row = DailyWorkReportHistoryModel(
            id=rpt_id,
            organization_id=st.organization_id,
            station_id=st.id,
            report_type=payload.reportType,
            report_type_label=payload.reportTypeLabel,
            from_date=payload.fromDate,
            to_date=payload.toDate,
            total_days=payload.totalDays,
            bunk_code=payload.bunkCode,
            bunk_name=payload.bunkName,
            generated_date=now,
            generated_by=user.full_name,
            total_revenue=round2(payload.totalRevenue),
            net_summary=round2(payload.netSummary),
            compiled_report=payload.compiledReport,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return DailyWorkReportHistoryRecord(
            reportId=row.id,
            reportType=row.report_type,
            reportTypeLabel=row.report_type_label,
            fromDate=row.from_date,
            toDate=row.to_date,
            totalDays=row.total_days,
            bunkId=row.station_id,
            bunkCode=row.bunk_code,
            bunkName=row.bunk_name,
            generatedDate=row.generated_date,
            generatedBy=row.generated_by,
            totalRevenue=float(row.total_revenue),
            netSummary=float(row.net_summary),
            compiledReport=row.compiled_report,
        )

    # ------------------------------------------------------------------
    # DYNAMIC REPORTS, ANALYTICS, DAILY OPERATIONS & DASHBOARDS
    # ------------------------------------------------------------------
    @staticmethod
    def get_report_dataset(
        db: Session,
        user: AuthenticatedContext,
        category: str,
        station_id: Optional[str] = None,
    ) -> ReportDataset:
        allowed = get_allowed_station_ids(user, db)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            target_stations = [station_id]
        else:
            target_stations = allowed or [s.id for s in db.query(Station).all()]

        if category in ("SALES", "PAYMENT_RECONCILIATION"):
            recs = (
                db.query(PaymentReconciliationModel)
                .filter(PaymentReconciliationModel.station_id.in_(target_stations))
                .all()
            )
            return ReportDataset(
                columns=[
                    ReportColumn(key="shiftId", label="Shift ID"),
                    ReportColumn(key="stationId", label="Station"),
                    ReportColumn(key="expectedAmount", label="Expected", isNumeric=True),
                    ReportColumn(key="recordedAmount", label="Collected", isNumeric=True),
                    ReportColumn(key="variance", label="Variance", isNumeric=True),
                    ReportColumn(key="status", label="Status"),
                ],
                rows=[
                    {
                        "id": r.id,
                        "shiftId": r.shift_id,
                        "stationId": r.station_id,
                        "expectedAmount": float(r.expected_amount),
                        "recordedAmount": float(r.recorded_amount),
                        "variance": float(r.variance),
                        "status": r.status,
                    }
                    for r in recs
                ],
                metrics=[
                    ReportSummaryMetric(
                        id="total-expected",
                        label="Total Expected",
                        value=round2(sum(float(r.expected_amount) for r in recs)),
                        isCurrency=True,
                    ),
                    ReportSummaryMetric(
                        id="total-collected",
                        label="Total Collected",
                        value=round2(sum(float(r.recorded_amount) for r in recs)),
                        isCurrency=True,
                    ),
                    ReportSummaryMetric(
                        id="total-variance",
                        label="Net Variance",
                        value=round2(sum(float(r.variance) for r in recs)),
                        isCurrency=True,
                    ),
                    ReportSummaryMetric(id="count", label="Reconciliations", value=len(recs)),
                ],
            )

        if category == "FUEL_INVENTORY":
            invs = (
                db.query(FuelInventoryModel)
                .filter(FuelInventoryModel.station_id.in_(target_stations))
                .all()
            )
            return ReportDataset(
                columns=[
                    ReportColumn(key="tankId", label="Tank"),
                    ReportColumn(key="fuelType", label="Fuel Type"),
                    ReportColumn(key="opening", label="Opening (L)", isNumeric=True),
                    ReportColumn(key="received", label="Receipts (L)", isNumeric=True),
                    ReportColumn(key="dispensed", label="Dispensed (L)", isNumeric=True),
                    ReportColumn(key="closing", label="Closing (L)", isNumeric=True),
                ],
                rows=[
                    {
                        "id": i.id,
                        "tankId": i.tank_id,
                        "fuelType": (i.fuel_type or {}).get("code", "FUEL"),
                        "opening": float(i.opening_stock),
                        "received": float(i.fuel_received),
                        "dispensed": float(i.fuel_dispensed),
                        "closing": float(i.closing_stock),
                    }
                    for i in invs
                ],
                metrics=[
                    ReportSummaryMetric(
                        id="closing",
                        label="Total Closing Stock",
                        value=f"{round2(sum(float(i.closing_stock) for i in invs)):,.2f} L",
                    ),
                    ReportSummaryMetric(
                        id="tanks",
                        label="Tracked Tanks",
                        value=len(invs),
                    ),
                ],
            )

        shifts = db.query(ShiftModel).filter(ShiftModel.station_id.in_(target_stations)).all()
        return ReportDataset(
            columns=[
                ReportColumn(key="shiftCode", label="Shift Code"),
                ReportColumn(key="shiftDate", label="Date"),
                ReportColumn(key="name", label="Shift Name"),
                ReportColumn(key="status", label="Status"),
            ],
            rows=[
                {
                    "id": s.id,
                    "shiftCode": s.shift_code,
                    "shiftDate": s.shift_date,
                    "name": s.name,
                    "status": s.status,
                }
                for s in shifts
            ],
            metrics=[ReportSummaryMetric(id="total", label="Total Records", value=len(shifts))],
        )

    @staticmethod
    def get_analytics(
        db: Session, user: AuthenticatedContext, station_id: Optional[str] = None
    ) -> AnalyticsDashboardData:
        allowed = get_allowed_station_ids(user, db)
        if station_id and station_id != "ALL":
            verify_station_access(user, station_id, db)
            targets = [station_id]
        else:
            targets = allowed or [s.id for s in db.query(Station).all()]

        recs = db.query(PaymentReconciliationModel).filter(PaymentReconciliationModel.station_id.in_(targets)).all()
        disp = db.query(FuelDispensingRecordModel).filter(FuelDispensingRecordModel.station_id.in_(targets)).all()
        invs = db.query(FuelInventoryModel).filter(FuelInventoryModel.station_id.in_(targets)).all()
        shifts = db.query(ShiftModel).filter(ShiftModel.station_id.in_(targets)).all()
        variances = db.query(ReconciliationRecordModel).filter(ReconciliationRecordModel.station_id.in_(targets)).all()
        maint = db.query(MaintenanceRecordModel).filter(MaintenanceRecordModel.station_id.in_(targets)).all()

        pay_totals = {"CASH": 0.0, "UPI": 0.0, "CARD": 0.0}
        for r in recs:
            for item in (r.payment_breakdown or []):
                m = item.get("method", "CASH")
                if m in pay_totals:
                    pay_totals[m] += float(item.get("amount", 0))

        total_sales = round2(sum(float(r.recorded_amount) for r in recs))
        total_dispensed = round2(sum(float(d.dispensed_quantity or 0) for d in disp))

        return AnalyticsDashboardData(
            salesTrend=AnalyticsTrendSeries(
                title="Sales Collections",
                data=[
                    DashboardChartPoint(label=r.shift_id, value=float(r.recorded_amount))
                    for r in recs[:7]
                ]
                or [DashboardChartPoint(label="Today", value=total_sales)],
                type="area",
                valuePrefix="₹",
            ),
            dispensingTrend=AnalyticsTrendSeries(
                title="Fuel Dispensed",
                data=[
                    DashboardChartPoint(label=d.nozzle_id, value=float(d.dispensed_quantity or 0))
                    for d in disp[:7]
                ]
                or [DashboardChartPoint(label="Today", value=total_dispensed)],
                type="bar",
                valueSuffix=" L",
            ),
            inventoryLevels=[
                AnalyticsDistributionData(
                    category=f"{i.tank_id} ({(i.fuel_type or {}).get('code', '')})",
                    value=float(i.closing_stock),
                )
                for i in invs
            ],
            shiftStatusDistribution=[
                AnalyticsDistributionData(
                    category=st,
                    value=sum(1 for s in shifts if s.status == st),
                )
                for st in sorted({s.status for s in shifts})
            ],
            reconciliationStatusDistribution=[
                AnalyticsDistributionData(
                    category=st,
                    value=sum(1 for v in variances if v.status == st),
                )
                for st in ("OPEN", "UNDER_REVIEW", "RESOLVED")
            ],
            paymentDistribution=[
                AnalyticsDistributionData(category=k, value=round2(v))
                for k, v in pay_totals.items()
            ],
            maintenanceStatusDistribution=[
                AnalyticsDistributionData(
                    category=st,
                    value=sum(1 for m in maint if m.status == st),
                )
                for st in sorted({m.status for m in maint})
            ],
            metrics=AnalyticsMetrics(
                totalSales=total_sales,
                totalDispensed=total_dispensed,
                openReconciliations=sum(1 for v in variances if v.status in ("OPEN", "UNDER_REVIEW")),
                activeShifts=sum(1 for s in shifts if s.status == "Open"),
            ),
        )

    @staticmethod
    def get_daily_operations(
        db: Session, user: AuthenticatedContext, station_id: str, target_date: Optional[str] = None
    ) -> dict:
        verify_station_access(user, station_id, db)
        dt = target_date or today_iso()

        shifts = db.query(ShiftModel).filter(ShiftModel.station_id == station_id).all()
        readings = db.query(MeterReadingModel).filter(MeterReadingModel.station_id == station_id).all()
        recs = db.query(PaymentReconciliationModel).filter(PaymentReconciliationModel.station_id == station_id).all()
        invs = db.query(FuelInventoryModel).filter(FuelInventoryModel.station_id == station_id).all()
        receipts = db.query(FuelReceiptModel).filter(FuelReceiptModel.station_id == station_id).all()
        variances = db.query(ReconciliationRecordModel).filter(ReconciliationRecordModel.station_id == station_id).all()
        maint = db.query(MaintenanceRecordModel).filter(MaintenanceRecordModel.station_id == station_id).all()
        docs = GovernanceService.list_compliance(db, user, station_id=station_id)

        summary = DailyOperationsSummary(
            stationId=station_id,
            date=dt,
            activeShifts=sum(1 for s in shifts if s.status == "Open"),
            shiftsPendingVerification=sum(1 for s in shifts if s.status in ("Submitted", "Under Verification")),
            meterReadingsPending=sum(1 for r in readings if r.status in ("Submitted", "Under Verification")),
            salesPendingReconciliation=sum(1 for r in recs if r.status in ("Submitted", "Under Reconciliation")),
            inventoryAlerts=sum(1 for i in invs if i.stock_status in ("Low", "Critical", "Unavailable")),
            deliveryDiscrepancies=sum(1 for r in receipts if r.status == "Discrepancy"),
            openVariances=sum(1 for v in variances if v.status in ("OPEN", "UNDER_REVIEW")),
            maintenanceIssues=sum(1 for m in maint if m.status != "CLOSED"),
            complianceAlerts=sum(1 for d in docs if d.status in ("EXPIRING_SOON", "EXPIRED")),
        )

        tasks: list[OperationalTask] = []
        now = utc_now_iso()
        if summary.shiftsPendingVerification > 0:
            tasks.append(
                OperationalTask(
                    id="task-shifts",
                    category="SHIFT",
                    title="Verify Submitted Shifts",
                    description=f"{summary.shiftsPendingVerification} shift(s) awaiting manager verification.",
                    severity="WARNING",
                    status="PENDING",
                    relatedRoute="/manager/shifts",
                    createdAt=now,
                )
            )
        if summary.openVariances > 0:
            tasks.append(
                OperationalTask(
                    id="task-variances",
                    category="AUDIT",
                    title="Review Open Variances",
                    description=f"{summary.openVariances} operational variance(s) require review.",
                    severity="CRITICAL",
                    status="PENDING",
                    relatedRoute="/manager/variances",
                    createdAt=now,
                )
            )
        if summary.inventoryAlerts > 0:
            tasks.append(
                OperationalTask(
                    id="task-inv",
                    category="INVENTORY",
                    title="Low Tank Stock Alert",
                    description=f"{summary.inventoryAlerts} tank(s) below recommended threshold.",
                    severity="WARNING",
                    status="PENDING",
                    relatedRoute="/manager/inventory",
                    createdAt=now,
                )
            )

        logs = GovernanceService.list_audit_logs(db, user, station_id=station_id)[:10]
        activities = [
            OperationalActivity(
                id=l.id,
                category="AUDIT",
                description=l.description,
                timestamp=l.performedAt,
                status="SUCCESS",
                relatedEntityId=l.entityId,
                relatedRoute="/manager/audit",
            )
            for l in logs
        ]

        return {"summary": summary, "tasks": tasks, "activities": activities}
