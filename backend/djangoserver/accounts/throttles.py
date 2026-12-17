from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from rest_framework.throttling import SimpleRateThrottle


class AuthScopedThrottle(SimpleRateThrottle):
    """Rate-limit sensitive auth endpoints by IP (+ optional submitted identifier)."""

    ident_field = None

    def get_rate(self):
        rates = (
            (getattr(settings, "REST_FRAMEWORK", {}) or {}).get(
                "DEFAULT_THROTTLE_RATES", {}
            )
            or {}
        )
        rate = rates.get(self.scope) or self.THROTTLE_RATES.get(self.scope)
        if not rate:
            raise ImproperlyConfigured(
                f"No throttle rate set for '{self.scope}' scope."
            )
        return rate

    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        if self.ident_field:
            try:
                value = request.data.get(self.ident_field)
            except Exception:
                value = None
            if value:
                ident = f"{ident}:{str(value).strip().lower()}"
        return self.cache_format % {
            "scope": self.scope,
            "ident": ident,
        }


class LoginThrottle(AuthScopedThrottle):
    scope = "login"
    ident_field = "phone"


class RegisterThrottle(AuthScopedThrottle):
    scope = "register"
    ident_field = "phone"


class PasswordResetThrottle(AuthScopedThrottle):
    scope = "password_reset"
    ident_field = "email"


class ResendVerificationThrottle(AuthScopedThrottle):
    scope = "resend_verification"
    ident_field = "email"


class VerifyEmailThrottle(AuthScopedThrottle):
    scope = "verify_email"
