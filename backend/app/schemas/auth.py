from typing import List, Optional
from app.schemas.common import AppPlane, BunkOSStatus, CamelModel, UserRole


class AuthUser(CamelModel):
    id: str
    fullName: str
    email: str
    phone: Optional[str] = None
    role: UserRole
    plane: AppPlane
    status: BunkOSStatus
    stationId: Optional[str] = None
    stationName: Optional[str] = None
    assignedStations: Optional[List[str]] = None
    organizationId: Optional[str] = None
    permissions: List[str]
    avatarUrl: Optional[str] = None
    lastActiveAt: Optional[str] = None
    createdAt: str


class AuthTokens(CamelModel):
    accessToken: str
    refreshToken: Optional[str] = None
    tokenType: str = "Bearer"
    expiresIn: Optional[int] = None
    expiresAt: Optional[str] = None


class AuthSession(CamelModel):
    user: AuthUser
    tokens: Optional[AuthTokens] = None
    isAuthenticated: bool
    createdAt: str
    lastActiveAt: str


class LoginRequest(CamelModel):
    identifier: str
    password: str
    rememberMe: Optional[bool] = False


class LoginResponse(CamelModel):
    user: AuthUser
    tokens: Optional[AuthTokens] = None
    landingRoute: str
    message: Optional[str] = None


class RefreshRequest(CamelModel):
    refreshToken: str


class ForgotPasswordRequest(CamelModel):
    email: str


class ForgotPasswordResponse(CamelModel):
    success: bool
    message: str
