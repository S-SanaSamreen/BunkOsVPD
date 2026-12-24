import asyncio
import os
import threading
from typing import Any

import httpx
from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL must be configured.")

SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
if not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError(
        "SUPABASE_SERVICE_ROLE_KEY must be configured; refusing to fall back to SUPABASE_ANON_KEY."
    )

# Preserved only for explicitly intended public-client use (never used for backend DB ops).
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "").strip() or None
SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY


class _ThreadLocalSupabaseProxy:
    """Provides each FastAPI worker thread its own isolated Supabase client.

    Sharing a single sync supabase-py / httpcore HTTP/2 client across worker
    threads causes StreamError / ProtocolError 500s on parallel requests.
    """

    def __init__(self) -> None:
        self._local = threading.local()

    def _get_client(self) -> Client:
        client = getattr(self._local, "client", None)
        if client is None:
            client = create_client(SUPABASE_URL, SUPABASE_KEY)
            self._local.client = client
        return client

    def reset_current_thread_client(self) -> None:
        if hasattr(self._local, "client"):
            delattr(self._local, "client")

    def __getattr__(self, name: str) -> Any:
        return getattr(self._get_client(), name)


supabase: Any = _ThreadLocalSupabaseProxy()

# Async HTTP client with connection pooling — used for async data queries
# Reuses TCP connections across requests (keep-alive), eliminating per-request handshake overhead
_async_client: httpx.AsyncClient | None = None


async def _with_retry(coro, retries: int = 3, delay: float = 1.0):
    """Retry a Supabase query on transient network errors."""
    last_error = None
    for attempt in range(retries):
        try:
            return await coro
        except (httpx.ReadError, httpx.ConnectError, httpx.TimeoutException) as e:
            last_error = e
            if attempt < retries - 1:
                await asyncio.sleep(delay * (attempt + 1))
                continue
            raise last_error
        except Exception as e:
            raise e


def get_async_client() -> httpx.AsyncClient:
    global _async_client
    if _async_client is None or _async_client.is_closed:
        _async_client = httpx.AsyncClient(
            base_url=f"{SUPABASE_URL}/rest/v1",
            headers={
                "apikey": SUPABASE_KEY,
                "Authorization": f"Bearer {SUPABASE_KEY}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
            timeout=30.0,
            limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
        )
    return _async_client


async def db_select(
    table: str,
    query: str = "*",
    filters: dict | None = None,
    order: str | None = None,
    limit: int | None = None,
) -> list:
    """Async SELECT with connection reuse and retry logic."""
    client = get_async_client()

    params: dict = {"select": query}
    if filters:
        params.update(filters)
    if order:
        params["order"] = order
    if limit:
        params["limit"] = str(limit)

    async def _query():
        r = await client.get(f"/{table}", params=params)
        r.raise_for_status()
        return r.json()

    return await _with_retry(_query())


async def db_insert(table: str, data: dict | list) -> list:
    """Async INSERT with retry logic."""
    client = get_async_client()

    async def _query():
        r = await client.post(f"/{table}", json=data)
        r.raise_for_status()
        return r.json()

    return await _with_retry(_query())


async def db_update(table: str, data: dict, filters: dict) -> list:
    """Async UPDATE with retry logic."""
    client = get_async_client()

    async def _query():
        r = await client.patch(f"/{table}", json=data, params=filters)
        r.raise_for_status()
        return r.json()

    return await _with_retry(_query())


async def db_upsert(table: str, data: dict | list, on_conflict: str | None = None) -> list:
    """Async UPSERT with retry logic."""
    client = get_async_client()

    headers = {}
    if on_conflict:
        headers["Prefer"] = f"return=representation,resolution=merge-duplicates,on_conflict={on_conflict}"

    async def _query():
        r = await client.post(f"/{table}", json=data, headers=headers)
        r.raise_for_status()
        return r.json()

    return await _with_retry(_query())
