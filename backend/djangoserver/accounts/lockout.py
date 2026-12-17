import math
import time

from django.conf import settings
from django.core.cache import cache


def _normalize(identifier: str) -> str:
    return (identifier or "").strip().lower()


def _failure_key(identifier: str) -> str:
    return f"login:fail:{_normalize(identifier)}"


def _lock_key(identifier: str) -> str:
    return f"login:lock:{_normalize(identifier)}"


def get_lockout_remaining(identifier: str) -> int:
    expires_at = cache.get(_lock_key(identifier))
    if not expires_at:
        return 0
    remaining = int(float(expires_at) - time.time())
    return max(remaining, 0)


def register_failure(identifier: str) -> int:
    max_attempts = int(getattr(settings, "LOGIN_MAX_FAILED_ATTEMPTS", 5))
    window = int(getattr(settings, "LOGIN_FAILURE_WINDOW_SECONDS", 900))
    lockout = int(getattr(settings, "LOGIN_LOCKOUT_SECONDS", 900))

    failure_key = _failure_key(identifier)
    try:
        cache.add(failure_key, 0, timeout=window)
        count = cache.incr(failure_key)
    except ValueError:
        cache.set(failure_key, 1, timeout=window)
        count = 1

    if count >= max_attempts:
        cache.set(_lock_key(identifier), time.time() + lockout, timeout=lockout)
        cache.delete(failure_key)

    return count


def clear_failures(identifier: str) -> None:
    cache.delete(_failure_key(identifier))
    cache.delete(_lock_key(identifier))


def lockout_message(remaining_seconds: int) -> str:
    minutes = max(1, math.ceil(remaining_seconds / 60))
    return f"Too many failed attempts. Try again in {minutes} minute{'s' if minutes != 1 else ''}."
