import uuid
from typing import Optional

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models.assets import FuelDispenser, FuelNozzle, FuelTank
from app.models.core import (
    Organization,
    OrganizationSubscription,
    PlatformAuditLog,
    PlatformFeature,
    Station,
    SubscriptionPlan,
    SupportIssue,
    UserProfile,
    UserStationAssignment,
    Zone,
)
from app.permissions.rbac import AuthenticatedContext
from app.schemas.core import (
    OrganizationFormData,
    PlatformAuditLog as PlatformAuditLogSchema,
    PlatformFeature as PlatformFeatureSchema,
    PlatformStation,
    PlatformUser,
    Organization as OrganizationSchema,
    OrganizationSubscription as OrgSubscriptionSchema,
    SubscriptionPlan as SubscriptionPlanSchema,
    SupportIssue as SupportIssueSchema,
    SupportIssueUpdatePayload,
    ZoneFormData,
    ZoneSchema,
)
from app.utils.helpers import utc_now_iso


def _log_platform_event(
    db: Session,
    actor: AuthenticatedContext,
    action: str,
    resource: str,
    resource_id: str,
    details: str,
    organization_id: Optional[str] = None,
) -> None:
    db.add(
        PlatformAuditLog(
            id=f"pal-{uuid.uuid4().hex[:10]}",
            timestamp=utc_now_iso(),
            actor=actor.full_name,
            actor_email=actor.email,
            actor_role=actor.role,
            action=action,
            organization_id=organization_id,
            resource=resource,
            resource_id=resource_id,
            result="SUCCESS",
            ip_address="127.0.0.1",
            details=details,
        )
    )


def _to_org_schema(db: Session, org: Organization) -> OrganizationSchema:
    station_count = db.query(Station).filter(Station.organization_id == org.id).count()
    user_count = db.query(UserProfile).filter(UserProfile.organization_id == org.id).count()
    active_users = (
        db.query(UserProfile)
        .filter(UserProfile.organization_id == org.id, UserProfile.status == "Active")
        .count()
    )
    return OrganizationSchema(
        id=org.id,
        name=org.name,
        legalName=org.legal_name,
        contactPerson=org.contact_person,
        email=org.email,
        phone=org.phone,
        status=org.status,  # type: ignore[arg-type]
        subscriptionPlan=org.subscription_plan,  # type: ignore[arg-type]
        subscriptionStatus=org.subscription_status,  # type: ignore[arg-type]
        subscriptionRenewalDate=org.subscription_renewal_date,
        stationCount=station_count,
        userCount=user_count,
        activeUsersCount=active_users,
        address=org.address,
        city=org.city,
        state=org.state,
        country=org.country,
        timezone=org.timezone,
        createdAt=org.created_at,
        lastActivityAt=org.last_activity_at,
        enabledFeatures=org.enabled_features or [],
    )


class ControlService:
    @staticmethod
    def get_dashboard_overview(db: Session) -> dict:
        orgs = db.query(Organization).order_by(Organization.created_at.desc()).all()
        stations = db.query(Station).all()
        users = db.query(UserProfile).all()
        subs = db.query(OrganizationSubscription).all()
        logs = (
            db.query(PlatformAuditLog)
            .order_by(PlatformAuditLog.timestamp.desc())
            .limit(10)
            .all()
        )
        org_map = {o.id: o.name for o in orgs}

        active_orgs = sum(1 for o in orgs if o.status == "Active")
        trial_orgs = sum(1 for o in orgs if o.status == "Trial")
        past_due_orgs = sum(
            1
            for o in orgs
            if o.subscription_status == "Past Due" or o.status == "Suspended"
        )
        active_stations = sum(1 for s in stations if s.status == "Active")
        active_users = sum(1 for u in users if u.status == "Active")
        active_subs = sum(1 for s in subs if s.status == "Active")
        support_issues = ControlService.list_support_issues(db)
        open_tickets = sum(
            1 for i in support_issues if i.status not in ("RESOLVED", "CLOSED")
        )

        plan_counts = {"Enterprise": 0, "Growth": 0, "Starter": 0}
        for o in orgs:
            plan_counts[o.subscription_plan] = plan_counts.get(o.subscription_plan, 0) + 1

        return {
            "metrics": {
                "totalOrganizations": len(orgs),
                "activeOrganizations": active_orgs,
                "totalStations": len(stations),
                "activeStations": active_stations,
                "totalUsers": len(users),
                "activeUsers": active_users,
                "activeSubscriptions": active_subs,
                "trialOrganizations": trial_orgs,
                "pastDueOrganizations": past_due_orgs,
                "openSupportTickets": open_tickets,
            },
            "growthTrend": [
                {"label": "Jul", "value": max(1, len(stations) - 2)},
                {"label": "Aug", "value": max(1, len(stations) - 1)},
                {"label": "Sep", "value": max(1, len(stations) - 1)},
                {"label": "Oct", "value": len(stations)},
                {"label": "Nov", "value": len(stations)},
                {"label": "Dec", "value": len(stations)},
            ],
            "subscriptionDistribution": [
                {"label": k, "value": v, "formattedValue": f"{v} Orgs"}
                for k, v in plan_counts.items()
            ],
            "recentOrganizations": [_to_org_schema(db, o) for o in orgs[:6]],
            "recentAuditLogs": [
                PlatformAuditLogSchema(
                    id=l.id,
                    timestamp=l.timestamp,
                    actor=l.actor,
                    actorEmail=l.actor_email,
                    actorRole=l.actor_role,
                    action=l.action,
                    organizationId=l.organization_id,
                    organizationName=org_map.get(l.organization_id or "", None),
                    resource=l.resource,
                    resourceId=l.resource_id,
                    result=l.result,  # type: ignore[arg-type]
                    ipAddress=l.ip_address,
                    details=l.details,
                )
                for l in logs
            ],
            "recentSupportIssues": support_issues[:5],
            "lastRefreshedAt": utc_now_iso(),
        }

    @staticmethod
    def list_organizations(
        db: Session,
        search: Optional[str] = None,
        status: Optional[str] = None,
        plan: Optional[str] = None,
    ) -> list[OrganizationSchema]:
        q = db.query(Organization)
        if status and status != "ALL":
            q = q.filter(Organization.status == status)
        if plan and plan != "ALL":
            q = q.filter(Organization.subscription_plan == plan)
        rows = q.order_by(Organization.created_at.desc()).all()
        if search:
            s = search.lower()
            rows = [
                r
                for r in rows
                if s in r.name.lower() or s in r.contact_person.lower() or s in r.email.lower()
            ]
        return [_to_org_schema(db, o) for o in rows]

    @staticmethod
    def get_organization(db: Session, org_id: str) -> OrganizationSchema:
        org = db.query(Organization).filter(Organization.id == org_id).first()
        if not org:
            raise NotFoundError("Organization not found.")
        return _to_org_schema(db, org)

    @staticmethod
    def create_organization(
        db: Session, data: OrganizationFormData, actor: AuthenticatedContext
    ) -> OrganizationSchema:
        now = utc_now_iso()
        org_id = f"dealer-{uuid.uuid4().hex[:6]}"
        org = Organization(
            id=org_id,
            name=data.name.strip(),
            legal_name=data.legalName.strip(),
            contact_person=data.contactPerson.strip(),
            email=data.email.strip().lower(),
            phone=data.phone.strip(),
            status=data.status,
            subscription_plan=data.subscriptionPlan,
            subscription_status="Trial" if data.status == "Trial" else "Active",
            subscription_renewal_date="2027-12-01T00:00:00Z",
            address=data.address.strip(),
            city=data.city.strip(),
            state=data.state.strip(),
            country=data.country.strip(),
            timezone=data.timezone,
            enabled_features=["shift_reconciliation", "dip_readings"],
            created_at=now,
            last_activity_at=now,
        )
        db.add(org)
        plan = (
            db.query(SubscriptionPlan)
            .filter(SubscriptionPlan.name == data.subscriptionPlan)
            .first()
        )
        if plan:
            db.add(
                OrganizationSubscription(
                    id=f"sub-{uuid.uuid4().hex[:8]}",
                    organization_id=org_id,
                    plan_id=plan.id,
                    status="Trial" if data.status == "Trial" else "Active",
                    amount=float(plan.price_per_month),
                    billing_interval=plan.billing_interval,
                    start_date=now,
                    renewal_date="2027-12-01T00:00:00Z",
                    auto_renew=True,
                )
            )
        _log_platform_event(
            db,
            actor,
            "ORGANIZATION_CREATED",
            "Organization",
            org_id,
            f"Created organization {org.name}",
            organization_id=org_id,
        )
        db.commit()
        db.refresh(org)
        return _to_org_schema(db, org)

    @staticmethod
    def update_organization(
        db: Session, org_id: str, data: dict, actor: AuthenticatedContext
    ) -> OrganizationSchema:
        org = db.query(Organization).filter(Organization.id == org_id).first()
        if not org:
            raise NotFoundError("Organization not found.")
        field_map = {
            "name": "name",
            "legalName": "legal_name",
            "contactPerson": "contact_person",
            "email": "email",
            "phone": "phone",
            "address": "address",
            "city": "city",
            "state": "state",
            "country": "country",
            "timezone": "timezone",
            "subscriptionPlan": "subscription_plan",
            "status": "status",
        }
        for k, col in field_map.items():
            if k in data and data[k] is not None:
                setattr(org, col, data[k])
        org.last_activity_at = utc_now_iso()
        _log_platform_event(
            db,
            actor,
            "ORGANIZATION_UPDATED",
            "Organization",
            org_id,
            f"Updated organization {org.name}",
            organization_id=org_id,
        )
        db.commit()
        db.refresh(org)
        return _to_org_schema(db, org)

    @staticmethod
    def set_organization_status(
        db: Session, org_id: str, status: str, actor: AuthenticatedContext
    ) -> OrganizationSchema:
        org = db.query(Organization).filter(Organization.id == org_id).first()
        if not org:
            raise NotFoundError("Organization not found.")
        org.status = status
        org.last_activity_at = utc_now_iso()
        _log_platform_event(
            db,
            actor,
            "ORGANIZATION_STATUS_CHANGED",
            "Organization",
            org_id,
            f"Set organization {org.name} status to {status}",
            organization_id=org_id,
        )
        db.commit()
        db.refresh(org)
        return _to_org_schema(db, org)

    @staticmethod
    def list_platform_stations(
        db: Session,
        search: Optional[str] = None,
        organization_id: Optional[str] = None,
        status: Optional[str] = None,
        city: Optional[str] = None,
    ) -> list[PlatformStation]:
        q = db.query(Station)
        if organization_id and organization_id != "ALL":
            q = q.filter(Station.organization_id == organization_id)
        if status and status != "ALL":
            q = q.filter(Station.status == status)
        if city:
            q = q.filter(Station.city.ilike(f"%{city}%"))
        rows = q.all()
        org_map = {o.id: o.name for o in db.query(Organization).all()}
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.name.lower() or s in r.code.lower() or s in r.city.lower()]

        result: list[PlatformStation] = []
        for st in rows:
            disp_cnt = db.query(FuelDispenser).filter(FuelDispenser.station_id == st.id).count()
            noz_cnt = db.query(FuelNozzle).filter(FuelNozzle.station_id == st.id).count()
            tnk_cnt = db.query(FuelTank).filter(FuelTank.station_id == st.id).count()
            assigns = (
                db.query(UserStationAssignment, UserProfile.role)
                .join(UserProfile, UserProfile.id == UserStationAssignment.user_id)
                .filter(UserStationAssignment.station_id == st.id)
                .all()
            )
            mgr_cnt = sum(1 for _, r in assigns if r == "STATION_MANAGER")
            att_cnt = sum(1 for _, r in assigns if r == "PUMP_OPERATOR")
            result.append(
                PlatformStation(
                    id=st.id,
                    code=st.code,
                    name=st.name,
                    organizationId=st.organization_id,
                    organizationName=org_map.get(st.organization_id, st.organization_id),
                    city=st.city,
                    state=st.state,
                    status=st.status,  # type: ignore[arg-type]
                    operatingStatus=st.operating_status,  # type: ignore[arg-type]
                    dispenserCount=disp_cnt,
                    nozzleCount=noz_cnt,
                    tankCount=tnk_cnt,
                    assignedManagersCount=mgr_cnt,
                    assignedAttendantsCount=att_cnt,
                    createdAt=st.created_at,
                    lastActivityAt=st.updated_at,
                )
            )
        return result

    @staticmethod
    def list_platform_users(
        db: Session,
        search: Optional[str] = None,
        organization_id: Optional[str] = None,
        role: Optional[str] = None,
        status: Optional[str] = None,
    ) -> list[PlatformUser]:
        q = db.query(UserProfile)
        if organization_id and organization_id != "ALL":
            q = q.filter(UserProfile.organization_id == organization_id)
        if role and role != "ALL":
            q = q.filter(UserProfile.role == role)
        if status and status != "ALL":
            q = q.filter(UserProfile.status == status)
        rows = q.all()
        org_map = {o.id: o.name for o in db.query(Organization).all()}
        st_map = {s.id: s.name for s in db.query(Station).all()}
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.full_name.lower() or s in r.email.lower()]

        out: list[PlatformUser] = []
        for u in rows:
            assigns = (
                db.query(UserStationAssignment.station_id)
                .filter(UserStationAssignment.user_id == u.id)
                .all()
            )
            sids = [a[0] for a in assigns]
            out.append(
                PlatformUser(
                    id=u.id,
                    name=u.full_name,
                    email=u.email,
                    phone=u.phone or "",
                    role=u.role,  # type: ignore[arg-type]
                    organizationId=u.organization_id or "platform",
                    organizationName=org_map.get(u.organization_id or "", "BunkOS Platform"),
                    stationIds=sids,
                    stationNames=[st_map.get(sid, sid) for sid in sids],
                    status=u.status,  # type: ignore[arg-type]
                    lastLoginAt=u.last_active_at or u.created_at,
                    createdAt=u.created_at,
                )
            )
        return out

    @staticmethod
    def set_platform_user_status(
        db: Session, user_id: str, status: str, actor: AuthenticatedContext
    ) -> PlatformUser:
        u = db.query(UserProfile).filter(UserProfile.id == user_id).first()
        if not u:
            raise NotFoundError("User not found.")
        u.status = status
        u.updated_at = utc_now_iso()
        _log_platform_event(
            db,
            actor,
            "USER_STATUS_CHANGED",
            "User",
            user_id,
            f"Changed status of {u.email} to {status}",
            organization_id=u.organization_id,
        )
        db.commit()
        return ControlService.list_platform_users(db, search=u.email)[0]

    @staticmethod
    def list_plans(db: Session) -> list[SubscriptionPlanSchema]:
        plans = db.query(SubscriptionPlan).all()
        subs = db.query(OrganizationSubscription).all()
        return [
            SubscriptionPlanSchema(
                id=p.id,
                name=p.name,
                code=p.code,  # type: ignore[arg-type]
                description=p.description,
                pricePerMonth=float(p.price_per_month),
                billingInterval=p.billing_interval,  # type: ignore[arg-type]
                maxStations=p.max_stations,
                maxUsers=p.max_users,
                status=p.status,  # type: ignore[arg-type]
                features=p.features or [],
                subscriberCount=sum(1 for s in subs if s.plan_id == p.id),
            )
            for p in plans
        ]

    @staticmethod
    def list_subscriptions(db: Session) -> list[OrgSubscriptionSchema]:
        subs = db.query(OrganizationSubscription).all()
        orgs = {o.id: o.name for o in db.query(Organization).all()}
        plans = {p.id: p for p in db.query(SubscriptionPlan).all()}
        out: list[OrgSubscriptionSchema] = []
        for s in subs:
            p = plans.get(s.plan_id)
            st_cnt = db.query(Station).filter(Station.organization_id == s.organization_id).count()
            u_cnt = db.query(UserProfile).filter(UserProfile.organization_id == s.organization_id).count()
            out.append(
                OrgSubscriptionSchema(
                    id=s.id,
                    organizationId=s.organization_id,
                    organizationName=orgs.get(s.organization_id, s.organization_id),
                    planId=s.plan_id,
                    planName=p.name if p else s.plan_id,
                    status=s.status,  # type: ignore[arg-type]
                    amount=float(s.amount),
                    billingInterval=s.billing_interval,  # type: ignore[arg-type]
                    startDate=s.start_date,
                    renewalDate=s.renewal_date,
                    currentStationsCount=st_cnt,
                    maxStations=p.max_stations if p else 10,
                    currentUsersCount=u_cnt,
                    maxUsers=p.max_users if p else 50,
                    autoRenew=s.auto_renew,
                )
            )
        return out

    @staticmethod
    def change_subscription(
        db: Session, org_id: str, plan_id: str, actor: AuthenticatedContext
    ) -> OrgSubscriptionSchema:
        sub = (
            db.query(OrganizationSubscription)
            .filter(OrganizationSubscription.organization_id == org_id)
            .first()
        )
        plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id).first()
        org = db.query(Organization).filter(Organization.id == org_id).first()
        if not sub or not plan or not org:
            raise NotFoundError("Subscription or plan not found.")
        sub.plan_id = plan.id
        sub.amount = float(plan.price_per_month)
        sub.billing_interval = plan.billing_interval
        sub.status = "Active"
        org.subscription_plan = plan.name
        org.subscription_status = "Active"
        _log_platform_event(
            db,
            actor,
            "SUBSCRIPTION_CHANGED",
            "Subscription",
            sub.id,
            f"Changed {org.name} plan to {plan.name}",
            organization_id=org_id,
        )
        db.commit()
        return [s for s in ControlService.list_subscriptions(db) if s.organizationId == org_id][0]

    @staticmethod
    def list_features(db: Session) -> list[PlatformFeatureSchema]:
        features = db.query(PlatformFeature).all()
        orgs = db.query(Organization).all()
        return [
            PlatformFeatureSchema(
                id=f.id,
                key=f.key,
                name=f.name,
                category=f.category,  # type: ignore[arg-type]
                description=f.description,
                globalStatus=f.global_status,  # type: ignore[arg-type]
                enabledOrgCount=sum(1 for o in orgs if f.key in (o.enabled_features or [])),
                tierRequirement=f.tier_requirement,  # type: ignore[arg-type]
                updatedAt=f.updated_at,
            )
            for f in features
        ]

    @staticmethod
    def update_global_feature(
        db: Session, key: str, status: str, actor: AuthenticatedContext
    ) -> PlatformFeatureSchema:
        f = db.query(PlatformFeature).filter(PlatformFeature.key == key).first()
        if not f:
            raise NotFoundError("Feature not found.")
        f.global_status = status
        f.updated_at = utc_now_iso()
        _log_platform_event(
            db, actor, "FEATURE_GLOBAL_UPDATED", "PlatformFeature", key, f"Set {key} to {status}"
        )
        db.commit()
        return [feat for feat in ControlService.list_features(db) if feat.key == key][0]

    @staticmethod
    def toggle_org_feature(
        db: Session, org_id: str, feature_key: str, enabled: bool, actor: AuthenticatedContext
    ) -> OrganizationSchema:
        org = db.query(Organization).filter(Organization.id == org_id).first()
        if not org:
            raise NotFoundError("Organization not found.")
        feats = list(org.enabled_features or [])
        if enabled and feature_key not in feats:
            feats.append(feature_key)
        elif not enabled and feature_key in feats:
            feats.remove(feature_key)
        org.enabled_features = feats
        org.last_activity_at = utc_now_iso()
        _log_platform_event(
            db,
            actor,
            "ORGANIZATION_FEATURE_TOGGLED",
            "Organization",
            org_id,
            f"{'Enabled' if enabled else 'Disabled'} {feature_key}",
            organization_id=org_id,
        )
        db.commit()
        return _to_org_schema(db, org)

    @staticmethod
    def list_support_issues(
        db: Session,
        search: Optional[str] = None,
        organization_id: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        category: Optional[str] = None,
    ) -> list[SupportIssueSchema]:
        q = db.query(SupportIssue)
        if organization_id and organization_id != "ALL":
            q = q.filter(SupportIssue.organization_id == organization_id)
        if status and status != "ALL":
            q = q.filter(SupportIssue.status == status)
        if priority and priority != "ALL":
            q = q.filter(SupportIssue.priority == priority)
        if category and category != "ALL":
            q = q.filter(SupportIssue.category == category)
        rows = q.order_by(SupportIssue.updated_at.desc()).all()
        orgs = {o.id: o.name for o in db.query(Organization).all()}
        sts = {s.id: s.name for s in db.query(Station).all()}
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.subject.lower() or s in r.description.lower()]
        return [
            SupportIssueSchema(
                id=r.id,
                organizationId=r.organization_id,
                organizationName=orgs.get(r.organization_id, r.organization_id),
                stationId=r.station_id,
                stationName=sts.get(r.station_id or "", None),
                reportedBy=r.reported_by,
                reportedByEmail=r.reported_by_email,
                category=r.category,  # type: ignore[arg-type]
                priority=r.priority,  # type: ignore[arg-type]
                status=r.status,  # type: ignore[arg-type]
                subject=r.subject,
                description=r.description,
                assignedTo=r.assigned_to,
                internalNotes=r.internal_notes or [],
                createdAt=r.created_at,
                updatedAt=r.updated_at,
            )
            for r in rows
        ]

    @staticmethod
    def update_support_issue(
        db: Session, issue_id: str, payload: SupportIssueUpdatePayload, actor: AuthenticatedContext
    ) -> SupportIssueSchema:
        issue = db.query(SupportIssue).filter(SupportIssue.id == issue_id).first()
        if not issue:
            raise NotFoundError("Support issue not found.")
        now = utc_now_iso()
        issue.status = payload.status
        if payload.assignedTo is not None:
            issue.assigned_to = payload.assignedTo
        if payload.note:
            notes = list(issue.internal_notes or [])
            notes.append(
                {
                    "id": f"note-{uuid.uuid4().hex[:6]}",
                    "author": actor.full_name,
                    "text": payload.note,
                    "createdAt": now,
                }
            )
            issue.internal_notes = notes
        issue.updated_at = now
        _log_platform_event(
            db,
            actor,
            "SUPPORT_ISSUE_UPDATED",
            "SupportIssue",
            issue_id,
            f"Updated ticket to {payload.status}",
            organization_id=issue.organization_id,
        )
        db.commit()
        return [i for i in ControlService.list_support_issues(db) if i.id == issue_id][0]

    @staticmethod
    def list_audit_logs(
        db: Session,
        search: Optional[str] = None,
        organization_id: Optional[str] = None,
        action: Optional[str] = None,
        result: Optional[str] = None,
    ) -> list[PlatformAuditLogSchema]:
        q = db.query(PlatformAuditLog)
        if organization_id and organization_id != "ALL":
            q = q.filter(PlatformAuditLog.organization_id == organization_id)
        if action and action != "ALL":
            q = q.filter(PlatformAuditLog.action == action)
        if result and result != "ALL":
            q = q.filter(PlatformAuditLog.result == result)
        rows = q.order_by(PlatformAuditLog.timestamp.desc()).all()
        orgs = {o.id: o.name for o in db.query(Organization).all()}
        if search:
            s = search.lower()
            rows = [r for r in rows if s in r.details.lower() or s in r.actor.lower() or s in r.action.lower()]
        return [
            PlatformAuditLogSchema(
                id=r.id,
                timestamp=r.timestamp,
                actor=r.actor,
                actorEmail=r.actor_email,
                actorRole=r.actor_role,
                action=r.action,
                organizationId=r.organization_id,
                organizationName=orgs.get(r.organization_id or "", None),
                resource=r.resource,
                resourceId=r.resource_id,
                result=r.result,  # type: ignore[arg-type]
                ipAddress=r.ip_address,
                details=r.details,
            )
            for r in rows
        ]

    # --- Zones (Multi-Tenant Hierarchy) ---
    @staticmethod
    def list_zones(db: Session, user: AuthenticatedContext) -> list[ZoneSchema]:
        q = db.query(Zone)
        if user.plane != "CONTROL":
            q = q.filter(Zone.organization_id == user.organization_id)
        rows = q.order_by(Zone.name.asc()).all()
        return [
            ZoneSchema(
                id=z.id,
                organizationId=z.organization_id,
                name=z.name,
                code=z.code,
                state=z.state,
                region=z.region,
                status=z.status,  # type: ignore[arg-type]
                createdAt=z.created_at,
                updatedAt=z.updated_at,
            )
            for z in rows
        ]

    @staticmethod
    def create_zone(db: Session, data: ZoneFormData, user: AuthenticatedContext) -> ZoneSchema:
        org_id = user.organization_id or "dealer-01"
        existing = (
            db.query(Zone)
            .filter(Zone.organization_id == org_id, Zone.code == data.code.strip().upper())
            .first()
        )
        if existing:
            raise ConflictError(f"Zone code '{data.code}' already exists.", field="code")
        now = utc_now_iso()
        z = Zone(
            id=f"zone-{uuid.uuid4().hex[:8]}",
            organization_id=org_id,
            name=data.name.strip(),
            code=data.code.strip().upper(),
            state=data.state,
            region=data.region,
            status=data.status,
            created_at=now,
            updated_at=now,
        )
        db.add(z)
        db.commit()
        db.refresh(z)
        return ZoneSchema(
            id=z.id,
            organizationId=z.organization_id,
            name=z.name,
            code=z.code,
            state=z.state,
            region=z.region,
            status=z.status,  # type: ignore[arg-type]
            createdAt=z.created_at,
            updatedAt=z.updated_at,
        )
