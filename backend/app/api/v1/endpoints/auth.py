from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.permissions.rbac import AuthenticatedContext, get_current_user
from app.schemas.auth import (
    AuthSession,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LoginResponse,
    RefreshRequest,
)
from app.schemas.common import MessageResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/login",
    response_model=LoginResponse,
    status_code=status.HTTP_200_OK,
    summary="Authenticate user and issue session tokens",
)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    return AuthService.login(db, payload)


@router.post(
    "/logout",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign out current authenticated session",
)
def logout(_user: AuthenticatedContext = Depends(get_current_user)):
    return MessageResponse(success=True, message="Logged out successfully.")


@router.get(
    "/me",
    response_model=AuthSession,
    summary="Get verified current user profile, role, plane, and permissions",
)
def get_me(user: AuthenticatedContext = Depends(get_current_user)):
    return AuthService.get_current_session(user)


@router.post(
    "/refresh",
    response_model=AuthSession,
    summary="Refresh access token using a valid refresh token",
)
def refresh_token(payload: RefreshRequest, db: Session = Depends(get_db)):
    return AuthService.refresh_session(db, payload.refreshToken)


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    summary="Request password reset verification email",
)
def forgot_password(payload: ForgotPasswordRequest):
    return AuthService.request_password_reset(payload)
