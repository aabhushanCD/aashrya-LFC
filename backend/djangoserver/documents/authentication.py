# authentication.py
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.conf import settings


class CookieJWTAuthentication(JWTAuthentication):
    """
    Authenticate using JWT stored in HttpOnly cookies.
    """

    def authenticate(self, request):
        # 1. Try Authorization header first (optional but good)
        header = self.get_header(request)
        if header is not None:
            raw_token = self.get_raw_token(header)
        else:
            # 2. Fallback to cookie
            raw_token = request.COOKIES.get("access_token")

        if raw_token is None:
            return None  # DRF will treat as unauthenticated

        try:
            validated_token = self.get_validated_token(raw_token)
        except Exception:
            raise AuthenticationFailed("Invalid or expired token")

        return self.get_user(validated_token), validated_token
