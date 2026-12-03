from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.permissions.rbac import AuthenticatedContext, require_plane, require_roles
from app.schemas.core import (
    ChangeSubscriptionPayload,
    FeatureStatusPayload,
    FeatureTogglePayload,
    Organization,
    OrganizationFormData,
    OrganizationStatusPayload,
    OrganizationSubscription,
    PlatformAuditLog,
    PlatformFeature,
    PlatformStation,
    PlatformUser,
    PlatformUserStatusPayload,
    SubscriptionPlan,
    SupportIssue,
    SupportIssueUpdatePayload,
    ZoneFormData,
    ZoneSchema,
)
from app.services.control_service import ControlService

router = APIRouter(tags=["Control Plane & Multi-Tenancy"])


@router.get("/control/dashboard", summary="Control plane platform overview")
def control_dashboard(
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.get_dashboard_overview(db)


@router.get("/control/organizations", response_model=List[Organization])
def list_organizations(
    search: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    plan: Optional[str] = None,
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_organizations(db, search=search, status=status_filter, plan=plan)


@router.get("/control/organizations/{org_id}", response_model=Organization)
def get_organization(
    org_id: str,
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.get_organization(db, org_id)


@router.post("/control/organizations", response_model=Organization, status_code=status.HTTP_201_CREATED)
def create_organization(
    payload: OrganizationFormData,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.create_organization(db, payload, user)


@router.patch("/control/organizations/{org_id}", response_model=Organization)
def update_organization(
    org_id: str,
    payload: dict,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.update_organization(db, org_id, payload, user)


@router.patch("/control/organizations/{org_id}/status", response_model=Organization)
def set_organization_status(
    org_id: str,
    payload: OrganizationStatusPayload,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.set_organization_status(db, org_id, payload.status, user)


@router.get("/control/stations", response_model=List[PlatformStation])
def list_platform_stations(
    search: Optional[str] = None,
    organizationId: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    city: Optional[str] = None,
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_platform_stations(
        db, search=search, organization_id=organizationId, status=status_filter, city=city
    )


@router.get("/control/users", response_model=List[PlatformUser])
def list_platform_users(
    search: Optional[str] = None,
    organizationId: Optional[str] = None,
    role: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_platform_users(
        db, search=search, organization_id=organizationId, role=role, status=status_filter
    )


@router.patch("/control/users/{user_id}/status", response_model=PlatformUser)
def set_platform_user_status(
    user_id: str,
    payload: PlatformUserStatusPayload,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.set_platform_user_status(db, user_id, payload.status, user)


@router.get("/control/subscriptions/plans", response_model=List[SubscriptionPlan])
def list_plans(
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_plans(db)


@router.get("/control/subscriptions", response_model=List[OrganizationSubscription])
def list_subscriptions(
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_subscriptions(db)


@router.patch("/control/subscriptions/{org_id}", response_model=OrganizationSubscription)
def change_subscription(
    org_id: str,
    payload: ChangeSubscriptionPayload,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.change_subscription(db, org_id, payload.planId, user)


@router.get("/control/features", response_model=List[PlatformFeature])
def list_features(
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_features(db)


@router.patch("/control/features/{feature_key}", response_model=PlatformFeature)
def update_global_feature(
    feature_key: str,
    payload: FeatureStatusPayload,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.update_global_feature(db, feature_key, payload.status, user)


@router.patch("/control/organizations/{org_id}/features/{feature_key}", response_model=Organization)
def toggle_org_feature(
    org_id: str,
    feature_key: str,
    payload: FeatureTogglePayload,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.toggle_org_feature(db, org_id, feature_key, payload.enabled, user)


@router.get("/control/support-issues", response_model=List[SupportIssue])
def list_support_issues(
    search: Optional[str] = None,
    organizationId: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = None,
    category: Optional[str] = None,
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_support_issues(
        db,
        search=search,
        organization_id=organizationId,
        status=status_filter,
        priority=priority,
        category=category,
    )


@router.patch("/control/support-issues/{issue_id}", response_model=SupportIssue)
def update_support_issue(
    issue_id: str,
    payload: SupportIssueUpdatePayload,
    user: AuthenticatedContext = Depends(require_roles("SUPER_ADMIN", "SUPPORT_AGENT")),
    db: Session = Depends(get_db),
):
    return ControlService.update_support_issue(db, issue_id, payload, user)


@router.get("/control/audit-logs", response_model=List[PlatformAuditLog])
def list_platform_audit_logs(
    search: Optional[str] = None,
    organizationId: Optional[str] = None,
    action: Optional[str] = None,
    result: Optional[str] = None,
    _user: AuthenticatedContext = Depends(require_plane("CONTROL")),
    db: Session = Depends(get_db),
):
    return ControlService.list_audit_logs(
        db, search=search, organization_id=organizationId, action=action, result=result
    )


@router.get("/zones", response_model=List[ZoneSchema])
def list_zones(
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "STATION_MANAGER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.list_zones(db, user)


@router.post("/zones", response_model=ZoneSchema, status_code=status.HTTP_201_CREATED)
def create_zone(
    payload: ZoneFormData,
    user: AuthenticatedContext = Depends(require_roles("DEALER_OWNER", "SUPER_ADMIN")),
    db: Session = Depends(get_db),
):
    return ControlService.create_zone(db, payload, user)
