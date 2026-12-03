import os
import httpx
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.environ["SUPABASE_ANON_KEY"]

# Sync client — kept for auth operations only
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Async HTTP client with connection pooling — used for all data queries
# Reuses TCP connections across requests (keep-alive), eliminating per-request handshake overhead
_async_client: httpx.AsyncClient | None = None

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
            limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
        )
    return _async_client


async def db_select(table: str, query: str = "*", filters: dict | None = None,
                    order: str | None = None, limit: int | None = None) -> list:
    """Async SELECT with connection reuse."""
    client = get_async_client()
    params: dict = {"select": query}
    if filters:
        params.update(filters)
    if order:
        params["order"] = order
    if limit:
        params["limit"] = str(limit)
    r = await client.get(f"/{table}", params=params)
    r.raise_for_status()
    return r.json()


async def db_insert(table: str, data: dict | list) -> list:
    """Async INSERT."""
    client = get_async_client()
    r = await client.post(f"/{table}", json=data)
    r.raise_for_status()
    return r.json()


async def db_update(table: str, data: dict, filters: dict) -> list:
    """Async UPDATE."""
    client = get_async_client()
    r = await client.patch(f"/{table}", json=data, params=filters)
    r.raise_for_status()
    return r.json()


async def db_upsert(table: str, data: dict | list, on_conflict: str | None = None) -> list:
    """Async UPSERT."""
    client = get_async_client()
    headers = {}
    if on_conflict:
        headers["Prefer"] = f"return=representation,resolution=merge-duplicates,on_conflict={on_conflict}"
    r = await client.post(f"/{table}", json=data, headers=headers)
    r.raise_for_status()
    return r.json()
