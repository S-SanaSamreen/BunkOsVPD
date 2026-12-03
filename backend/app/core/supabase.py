from typing import Optional
from supabase import Client, create_client

from app.core.config import get_settings

_anon_client: Optional[Client] = None
_service_client: Optional[Client] = None


def get_supabase_anon_client() -> Optional[Client]:
    global _anon_client
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
        return None
    if _anon_client is None:
        _anon_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
    return _anon_client


def get_supabase_service_client() -> Optional[Client]:
    """Server-only Supabase client using service role key (never exposed to frontend)."""
    global _service_client
    settings = get_settings()
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        return None
    if _service_client is None:
        _service_client = create_client(
            settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY
        )
    return _service_client
