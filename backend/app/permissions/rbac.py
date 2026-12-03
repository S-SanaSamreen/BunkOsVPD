from dataclasses import dataclass
from typing import Callable, Iterable, Optional

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_and_verify_jwt

# Exact mirror of src/lib/permissions/permissions.ts
ROLE_PERMISSIONS: dict[str, list[str]] = {
    "DEALER_OWNER": [
        "station:read",
        "station:write",
        "fuel:read",
        "meter:read",
        "reconciliation:approve",
        "credit:manage",
        "compliance:upload",
    ],
    "STATION_MANAGER": [
        "station:read",
        "fuel:read",
        "fuel:dip_entry",
        "meter:read",
        "meter:submit",
        "reconciliation:approve",
        "credit:manage",
        "compliance:upload",
    ],
    "PUMP_OPERATOR": [
        "fuel:read",
        "meter:read",
        "meter:submit",
    ],
    "SUPER_ADMIN": [
        "station:read",
        "station:write",
        "fuel:read",
        "fuel:dip_entry",
        "meter:read",
        "meter:submit",
        "reconciliation:approve",
        "credit:manage",
        "compliance:upload",
        "system:admin",
        "support:read",
    ],
    "SUPPORT_AGENT": [
        "station:read",
        "support:read",
    ],
    "COMPLIANCE_AUDITOR": [
        "station:read",
        "fuel:read",
        "meter:read",
        "compliance:upload",
    ],
}

# Exact mirror of src/lib/constants/routes.ts ROLE_LANDING_ROUTES
ROLE_LANDING_ROUTES: dict[str, str] = {
    "DEALER_OWNER": "/dealer/dashboard",
    "STATION_MANAGER": "/manager/dashboard",
    "PUMP_OPERATOR": "/attendant/dashboard",
    "SUPER_ADMIN": "/control/dashboard",
    "SUPPORT_AGENT": "/control/dashboard",
    "COMPLIANCE_AUDITOR": "/control/audit-logs",
}

CONTROL_ROLES = {"SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"}
WEB_ROLES = {"DEALER_OWNER", "STATION_MANAGER", "PUMP_OPERATOR"}


@dataclass
class AuthenticatedContext:
    user_id: str
    email: str
    full_name: str
    role: str
    plane: str
    status: str
    organization_id: Optional[str]
    assigned_stations: list[str]
    primary_station_id: Optional[str]
    primary_station_name: Optional[str]
    permissions: list[str]
    phone: Optional[str]
    avatar_url: Optional[str]
    created_at: str
    last_active_at: Optional[str]


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthenticatedContext:
    token: Optional[str] = None
    if credentials and credentials.scheme.lower() == "bearer" and credentials.credentials:
        token = credentials.credentials.strip()
    else:
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.lower().startswith("bearer "):
            token = auth_header.split(" ", 1)[1].strip()

    if not token:
        raise UnauthorizedError("Missing or malformed Authorization header.")

    claims = decode_and_verify_jwt(token, expected_type="access")
    sub = claims.get("sub")
    email = claims.get("email")

    from app.models.core import Station, UserProfile, UserStationAssignment

    user: Optional[UserProfile] = None
    if sub:
        user = (
            db.query(UserProfile)
            .filter((UserProfile.auth_user_id == str(sub)) | (UserProfile.id == str(sub)))
            .first()
        )
    if not user and email:
        user = db.query(UserProfile).filter(UserProfile.email == email.lower()).first()

    if not user:
        raise UnauthorizedError("User account not found in BunkOS directory.")

    if user.status != "Active":
        raise ForbiddenError(
            "Account is currently inactive or suspended.",
            code="USER_INACTIVE",
        )

    assignments = (
        db.query(UserStationAssignment)
        .filter(UserStationAssignment.user_id == user.id)
        .all()
    )
    station_ids = [a.station_id for a in assignments]

    # Dealer owners have access to all stations in their organization
    if user.role == "DEALER_OWNER" and user.organization_id:
        org_stations = (
            db.query(Station)
            .filter(Station.organization_id == user.organization_id)
            .order_by(Station.id.asc())
            .all()
        )
        if not station_ids:
            station_ids = [s.id for s in org_stations]

    primary_station_id = station_ids[0] if station_ids else None
    primary_station_name: Optional[str] = None
    if primary_station_id:
        st = db.query(Station).filter(Station.id == primary_station_id).first()
        primary_station_name = st.name if st else None

    return AuthenticatedContext(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        plane=user.plane,
        status=user.status,
        organization_id=user.organization_id,
        assigned_stations=station_ids,
        primary_station_id=primary_station_id,
        primary_station_name=primary_station_name,
        permissions=ROLE_PERMISSIONS.get(user.role, []),
        phone=user.phone,
        avatar_url=user.avatar_url,
        created_at=user.created_at,
        last_active_at=user.last_active_at,
    )


def require_roles(*allowed_roles: str) -> Callable[[AuthenticatedContext], AuthenticatedContext]:
    def _dep(user: AuthenticatedContext = Depends(get_current_user)) -> AuthenticatedContext:
        if user.role not in allowed_roles:
            raise ForbiddenError(
                f"Role '{user.role}' is not authorized for this resource."
            )
        return user

    return _dep


def require_permission(permission: str) -> Callable[[AuthenticatedContext], AuthenticatedContext]:
    def _dep(user: AuthenticatedContext = Depends(get_current_user)) -> AuthenticatedContext:
        if permission not in user.permissions and "system:admin" not in user.permissions:
            raise ForbiddenError(
                f"Missing required permission '{permission}'."
            )
        return user

    return _dep


def require_plane(plane: str) -> Callable[[AuthenticatedContext], AuthenticatedContext]:
    def _dep(user: AuthenticatedContext = Depends(get_current_user)) -> AuthenticatedContext:
        if user.plane != plane:
            raise ForbiddenError(f"Access restricted to {plane} plane accounts.")
        return user

    return _dep


def verify_station_access(
    user: AuthenticatedContext,
    station_id: Optional[str],
    db: Session,
) -> Optional[str]:
    """
    Enforces multi-tenant and station-level isolation:
    - Control plane roles can inspect any station.
    - DEALER_OWNER can access any station within their organization_id.
    - STATION_MANAGER & PUMP_OPERATOR can only access explicitly assigned stations.
    """
    if user.plane == "CONTROL":
        return station_id

    from app.models.core import Station

    if not station_id or station_id == "ALL":
        if user.role == "DEALER_OWNER":
            return None
        if not user.assigned_stations:
            raise ForbiddenError("No stations assigned to this account.")
        return None  # Caller must restrict to user.assigned_stations

    station = db.query(Station).filter(Station.id == station_id).first()
    if not station:
        raise ForbiddenError("Requested station is inaccessible or does not exist.")

    if station.organization_id != user.organization_id:
        raise ForbiddenError("Cross-tenant station access denied.")

    if user.role != "DEALER_OWNER" and station_id not in user.assigned_stations:
        raise ForbiddenError("You are not assigned to the requested station.")

    return station_id


def get_allowed_station_ids(user: AuthenticatedContext, db: Session) -> Optional[list[str]]:
    """Returns allowed station IDs for the current user, or None for global Control access."""
    if user.plane == "CONTROL":
        return None

    from app.models.core import Station

    if user.role == "DEALER_OWNER":
        rows = (
            db.query(Station.id)
            .filter(Station.organization_id == user.organization_id)
            .all()
        )
        return [r[0] for r in rows]

    return list(user.assigned_stations)
