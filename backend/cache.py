"""Short-lived, private read cache. Supabase remains authoritative."""
import hashlib
import json
import logging
import os
from functools import lru_cache, wraps
from inspect import signature
from uuid import uuid4

import redis
from fastapi.concurrency import run_in_threadpool

log = logging.getLogger(__name__)
_pending_invalidation = False


@lru_cache(maxsize=1)
def _client(url):
    return redis.from_url(
        url, decode_responses=True, socket_connect_timeout=0.4, socket_timeout=0.5,
        health_check_interval=30,
    )


def _get_client():
    url = os.getenv("REDIS_URL")
    return _client(url) if url else None


def _prefix():
    project = os.getenv("SUPABASE_URL", "") + ":" + os.getenv("CACHE_NAMESPACE", "default")
    return "bunkos:v1:" + hashlib.sha256(project.encode()).hexdigest()[:20]


def redis_status():
    try:
        client = _get_client()
        if client is None:
            return "not_configured"
        return "connected" if client.ping() else "unavailable"
    except (redis.RedisError, OSError, ValueError):
        return "unavailable"


def invalidate():
    """Rotate the generation so even an in-flight old read cannot refill the new cache."""
    global _pending_invalidation
    try:
        client = _get_client()
        if client is not None:
            client.set(_prefix() + ":generation", uuid4().hex)
        _pending_invalidation = False
    except (redis.RedisError, OSError, ValueError):
        _pending_invalidation = True
        log.warning("Redis invalidation unavailable. Retrying before the next cached read.")


async def invalidate_after_write(request, call_next):
    if request.method not in {"POST", "PUT", "PATCH", "DELETE"} or request.url.path.startswith("/auth/"):
        return await call_next(request)
    try:
        return await call_next(request)
    finally:
        # Some operations may have already committed before a later step failed.
        await run_in_threadpool(invalidate)


def _generation_prefix(client):
    if _pending_invalidation:
        invalidate()
        if _pending_invalidation:
            return None
    prefix = _prefix()
    generation = client.get(prefix + ":generation")
    if generation is None:
        # An evicted generation must never revive old keys.
        client.set(prefix + ":generation", uuid4().hex, nx=True)
        generation = client.get(prefix + ":generation")
        if not generation:
            return None
    return f"{prefix}:{generation}"


def _named_key(client, key):
    prefix = _generation_prefix(client)
    return f"{prefix}:named:{key}" if prefix else None


def cache_get(key):
    try:
        client = _get_client()
        name = _named_key(client, key) if client is not None else None
        value = client.get(name) if name else None
        return json.loads(value) if value is not None else None
    except (redis.RedisError, OSError, ValueError, TypeError):
        return None


def _store(client, key, value, seconds):
    encoded = json.dumps(value, allow_nan=False)
    if len(encoded) <= 512_000:
        client.setex(key, seconds, encoded)


def cache_set(key, value, ttl_seconds=300):
    try:
        client = _get_client()
        name = _named_key(client, key) if client is not None else None
        if name:
            _store(client, name, value, ttl_seconds)
    except (redis.RedisError, OSError, ValueError, TypeError):
        pass


def cache_delete_prefix(prefix):
    if not prefix:
        return
    try:
        client = _get_client()
        name = _named_key(client, prefix) if client is not None else None
        if name:
            pattern = "".join("\\" + c if c in "\\*?[]" else c for c in name)
            for key in client.scan_iter(match=pattern + "*", count=100):
                client.delete(key)
    except (redis.RedisError, OSError, ValueError):
        invalidate()


def _read_key(client, endpoint, args):
    prefix = _generation_prefix(client)
    if not prefix:
        return None
    user = args.pop("_user", None) or args.pop("current_user", None)
    if not isinstance(user, dict) or not user.get("id"):
        return None
    scope = {k: user.get(k) for k in (
        "id", "role", "dealer_id", "station_ids", "assigned_stations",
        "permissions", "created_at", "updated_at",
    )}
    raw = json.dumps([endpoint, scope, args], sort_keys=True, ensure_ascii=False)
    return f"{prefix}:{hashlib.sha256(raw.encode()).hexdigest()}"


def cached_read(seconds):
    """Opt in only JSON reads. FastAPI resolves authentication and roles first."""
    def decorate(fn):
        sig = signature(fn)
        endpoint = fn.__module__ + "." + fn.__qualname__

        @wraps(fn)
        def read(*args, **kwargs):
            try:
                client = _get_client()
                if client is not None:
                    key = _read_key(client, endpoint, sig.bind(*args, **kwargs).arguments)
                    if key:
                        value = client.get(key)
                        if value is not None:
                            return json.loads(value)
                else:
                    key = None
            except (redis.RedisError, OSError, ValueError, TypeError):
                key = None
            result = fn(*args, **kwargs)
            if key and isinstance(result, (dict, list)):
                try:
                    _store(client, key, result, seconds)
                except (redis.RedisError, OSError, ValueError, TypeError):
                    pass
            return result

        return read
    return decorate
