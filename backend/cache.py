import json
import os
import threading
import time
from typing import Any

_redis_client = None
_memory_lock = threading.Lock()
_memory_cache: dict[str, tuple[float, Any]] = {}


def _get_client():
    global _redis_client
    redis_url = os.getenv("REDIS_URL")
    if not redis_url:
        return None
    if _redis_client is None:
        import redis
        _redis_client = redis.from_url(
            redis_url,
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
        )
    return _redis_client


def cache_get(key: str) -> Any | None:
    """Return cached JSON-decoded value or None on miss/error."""
    try:
        client = _get_client()
        if client:
            raw = client.get(key)
            return json.loads(raw) if raw is not None else None
        now = time.monotonic()
        with _memory_lock:
            entry = _memory_cache.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if now >= expires_at:
                _memory_cache.pop(key, None)
                return None
            return value
    except Exception:
        return None


def cache_set(key: str, value: Any, ttl_seconds: int = 60) -> None:
    """Cache JSON-serializable value with TTL; ignore errors."""
    try:
        client = _get_client()
        if client:
            client.setex(key, ttl_seconds, json.dumps(value, default=str))
            return
        with _memory_lock:
            _memory_cache[key] = (time.monotonic() + ttl_seconds, value)
    except Exception:
        pass


def cache_delete_prefix(prefix: str) -> None:
    """Delete all keys matching prefix*; ignore errors."""
    try:
        client = _get_client()
        if client:
            keys = list(client.scan_iter(match=f"{prefix}*"))
            if keys:
                client.delete(*keys)
            return
        with _memory_lock:
            matching = [k for k in _memory_cache if k.startswith(prefix)]
            for k in matching:
                _memory_cache.pop(k, None)
    except Exception:
        pass
