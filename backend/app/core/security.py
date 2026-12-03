import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from typing import Any, Optional

import jwt
from jwt import PyJWKClient

from app.core.config import get_settings
from app.core.exceptions import UnauthorizedError


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256$120000${salt}${digest.hex()}"


def verify_password(plain_password: str, stored_hash: str) -> bool:
    if not stored_hash:
        return False
    try:
        algo, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        digest = hashlib.pbkdf2_hmac(
            "sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), iterations
        )
        return hmac.compare_digest(digest.hex(), expected_hex)
    except Exception:
        return False


def create_local_access_token(
    subject: str,
    email: str,
    expires_minutes: Optional[int] = None,
) -> tuple[str, int, str]:
    settings = get_settings()
    ttl_minutes = expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES
    now = datetime.now(timezone.utc)
    exp = now + timedelta(minutes=ttl_minutes)
    payload = {
        "sub": subject,
        "email": email,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
        "iss": "bunkos-fastapi",
    }
    token = jwt.encode(payload, settings.LOCAL_JWT_SECRET, algorithm="HS256")
    return token, ttl_minutes * 60, exp.isoformat()


def create_local_refresh_token(subject: str, email: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    exp = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": subject,
        "email": email,
        "type": "refresh",
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
        "iss": "bunkos-fastapi",
    }
    return jwt.encode(payload, settings.LOCAL_JWT_SECRET, algorithm="HS256")


@lru_cache
def _get_supabase_jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url)


def decode_and_verify_jwt(token: str, expected_type: str = "access") -> dict[str, Any]:
    """
    Verify JWT against Supabase (JWKS RS256/ES256 or SUPABASE_JWT_SECRET HS256)
    or local FastAPI HS256 tokens when running without Supabase Auth.
    """
    settings = get_settings()

    try:
        header = jwt.get_unverified_header(token)
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid authentication token format.") from exc

    alg = header.get("alg", "HS256")

    # 1. Asymmetric Supabase Auth JWT (RS256 / ES256 via JWKS)
    if alg in ("RS256", "ES256") and settings.SUPABASE_URL:
        jwks_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
        try:
            jwks_client = _get_supabase_jwks_client(jwks_url)
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            return jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience="authenticated",
            )
        except jwt.PyJWTError as exc:
            raise UnauthorizedError("Invalid or expired Supabase session token.") from exc

    # 2. Symmetric Supabase JWT (HS256 via SUPABASE_JWT_SECRET)
    if settings.SUPABASE_JWT_SECRET:
        try:
            return jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )
        except jwt.PyJWTError:
            # Fall through to local token verification if issued by local FastAPI auth
            pass

    # 3. Local FastAPI JWT verification
    try:
        payload = jwt.decode(
            token,
            settings.LOCAL_JWT_SECRET,
            algorithms=["HS256"],
            issuer="bunkos-fastapi",
        )
        if expected_type and payload.get("type") != expected_type:
            raise UnauthorizedError("Invalid token type.")
        return payload
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedError("Session token has expired.", code="SESSION_EXPIRED") from exc
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid authentication token.") from exc
