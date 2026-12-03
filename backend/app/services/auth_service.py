from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import (
    create_local_access_token,
    create_local_refresh_token,
    decode_and_verify_jwt,
    verify_password,
)
from app.core.supabase import get_supabase_anon_client
from app.models.core import Station, UserProfile, UserStationAssignment
from app.permissions.rbac import ROLE_LANDING_ROUTES, ROLE_PERMISSIONS, AuthenticatedContext
from app.schemas.auth import (
    AuthSession,
    AuthTokens,
    AuthUser,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LoginResponse,
)
from app.utils.helpers import utc_now_iso


def build_auth_user_from_model(user: UserProfile, db: Session) -> AuthUser:
    assignments = (
        db.query(UserStationAssignment)
        .filter(UserStationAssignment.user_id == user.id)
        .all()
    )
    station_ids = [a.station_id for a in assignments]

    if user.role == "DEALER_OWNER" and user.organization_id and not station_ids:
        station_ids = [
            s.id
            for s in db.query(Station)
            .filter(Station.organization_id == user.organization_id)
            .order_by(Station.id.asc())
            .all()
        ]

    primary_station_id = station_ids[0] if station_ids else None
    primary_station_name = None
    if primary_station_id:
        st = db.query(Station).filter(Station.id == primary_station_id).first()
        primary_station_name = st.name if st else None

    return AuthUser(
        id=user.id,
        fullName=user.full_name,
        email=user.email,
        phone=user.phone,
        role=user.role,  # type: ignore[arg-type]
        plane=user.plane,  # type: ignore[arg-type]
        status=user.status,  # type: ignore[arg-type]
        stationId=primary_station_id,
        stationName=primary_station_name,
        assignedStations=station_ids,
        organizationId=user.organization_id,
        permissions=ROLE_PERMISSIONS.get(user.role, []),
        avatarUrl=user.avatar_url,
        lastActiveAt=user.last_active_at,
        createdAt=user.created_at,
    )


def build_auth_user_from_context(ctx: AuthenticatedContext) -> AuthUser:
    return AuthUser(
        id=ctx.user_id,
        fullName=ctx.full_name,
        email=ctx.email,
        phone=ctx.phone,
        role=ctx.role,  # type: ignore[arg-type]
        plane=ctx.plane,  # type: ignore[arg-type]
        status=ctx.status,  # type: ignore[arg-type]
        stationId=ctx.primary_station_id,
        stationName=ctx.primary_station_name,
        assignedStations=ctx.assigned_stations,
        organizationId=ctx.organization_id,
        permissions=ctx.permissions,
        avatarUrl=ctx.avatar_url,
        lastActiveAt=ctx.last_active_at,
        createdAt=ctx.created_at,
    )


class AuthService:
    @staticmethod
    def login(db: Session, payload: LoginRequest) -> LoginResponse:
        settings = get_settings()
        identifier = payload.identifier.strip().lower()
        if not identifier or not payload.password:
            raise UnauthorizedError(
                "Invalid username or password. Please check your credentials.",
                code="INVALID_CREDENTIALS",
            )

        # Lookup user profile by exact email or email prefix
        user = db.query(UserProfile).filter(UserProfile.email == identifier).first()
        if not user and "@" not in identifier:
            user = (
                db.query(UserProfile)
                .filter(UserProfile.email.ilike(f"{identifier}@%"))
                .first()
            )

        if not user:
            raise UnauthorizedError(
                "Invalid username or password. Please check your credentials.",
                code="INVALID_CREDENTIALS",
            )

        if user.status != "Active":
            raise ForbiddenError(
                "Account is currently inactive. Contact your Station Dealer or Administrator.",
                code="USER_INACTIVE",
            )

        tokens: AuthTokens | None = None

        # Prefer Supabase Auth when configured & user is linked to Supabase auth.users
        if settings.AUTH_USE_SUPABASE and settings.supabase_configured and user.auth_user_id:
            sb = get_supabase_anon_client()
            if sb is not None:
                try:
                    auth_res = sb.auth.sign_in_with_password(
                        {"email": user.email, "password": payload.password}
                    )
                    if auth_res and auth_res.session:
                        tokens = AuthTokens(
                            accessToken=auth_res.session.access_token,
                            refreshToken=auth_res.session.refresh_token,
                            tokenType="Bearer",
                            expiresIn=auth_res.session.expires_in,
                        )
                except Exception as exc:
                    raise UnauthorizedError(
                        "Invalid username or password. Please check your credentials.",
                        code="INVALID_CREDENTIALS",
                    ) from exc

        # Fallback: verify local password hash & mint signed HS256 JWT
        if tokens is None:
            if not verify_password(payload.password, user.password_hash or ""):
                raise UnauthorizedError(
                    "Invalid username or password. Please check your credentials.",
                    code="INVALID_CREDENTIALS",
                )
            access_token, expires_in, expires_at = create_local_access_token(
                subject=user.id,
                email=user.email,
            )
            refresh_token = create_local_refresh_token(subject=user.id, email=user.email)
            tokens = AuthTokens(
                accessToken=access_token,
                refreshToken=refresh_token,
                tokenType="Bearer",
                expiresIn=expires_in,
                expiresAt=expires_at,
            )

        now = utc_now_iso()
        user.last_active_at = now
        db.commit()
        db.refresh(user)

        auth_user = build_auth_user_from_model(user, db)
        landing_route = ROLE_LANDING_ROUTES.get(user.role, "/")
        return LoginResponse(
            user=auth_user,
            tokens=tokens,
            landingRoute=landing_route,
            message=f"Welcome back, {auth_user.fullName}!",
        )

    @staticmethod
    def get_current_session(ctx: AuthenticatedContext) -> AuthSession:
        now = utc_now_iso()
        return AuthSession(
            user=build_auth_user_from_context(ctx),
            tokens=None,
            isAuthenticated=True,
            createdAt=ctx.created_at,
            lastActiveAt=now,
        )

    @staticmethod
    def refresh_session(db: Session, refresh_token: str) -> AuthSession:
        settings = get_settings()
        if settings.AUTH_USE_SUPABASE and settings.supabase_configured:
            sb = get_supabase_anon_client()
            if sb is not None:
                try:
                    res = sb.auth.refresh_session(refresh_token)
                    if res and res.session and res.user:
                        profile = (
                            db.query(UserProfile)
                            .filter(UserProfile.auth_user_id == str(res.user.id))
                            .first()
                        )
                        if profile and profile.status == "Active":
                            now = utc_now_iso()
                            return AuthSession(
                                user=build_auth_user_from_model(profile, db),
                                tokens=AuthTokens(
                                    accessToken=res.session.access_token,
                                    refreshToken=res.session.refresh_token,
                                    tokenType="Bearer",
                                    expiresIn=res.session.expires_in,
                                ),
                                isAuthenticated=True,
                                createdAt=profile.created_at,
                                lastActiveAt=now,
                            )
                except Exception:
                    pass

        claims = decode_and_verify_jwt(refresh_token, expected_type="refresh")
        sub = claims.get("sub")
        user = db.query(UserProfile).filter(UserProfile.id == str(sub)).first()
        if not user or user.status != "Active":
            raise UnauthorizedError("Invalid or inactive refresh session.", code="SESSION_EXPIRED")

        access_token, expires_in, expires_at = create_local_access_token(
            subject=user.id, email=user.email
        )
        new_refresh = create_local_refresh_token(subject=user.id, email=user.email)
        now = utc_now_iso()
        return AuthSession(
            user=build_auth_user_from_model(user, db),
            tokens=AuthTokens(
                accessToken=access_token,
                refreshToken=new_refresh,
                tokenType="Bearer",
                expiresIn=expires_in,
                expiresAt=expires_at,
            ),
            isAuthenticated=True,
            createdAt=user.created_at,
            lastActiveAt=now,
        )

    @staticmethod
    def request_password_reset(payload: ForgotPasswordRequest) -> ForgotPasswordResponse:
        email = payload.email.strip().lower()
        if not email or "@" not in email:
            raise UnauthorizedError("Please provide a valid email address.")

        settings = get_settings()
        if settings.AUTH_USE_SUPABASE and settings.supabase_configured:
            sb = get_supabase_anon_client()
            if sb is not None:
                try:
                    sb.auth.reset_password_for_email(email)
                except Exception:
                    pass

        return ForgotPasswordResponse(
            success=True,
            message=f"If an active BunkOS account exists for {email}, a password reset verification link has been sent.",
        )
