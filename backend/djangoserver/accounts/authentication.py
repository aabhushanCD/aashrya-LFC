from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication


class CookieJWTAuthentication(JWTAuthentication):
    """
    Reads JWT from cookies instead of Authorization header and rejects tokens
    issued before the user's current password version.
    """

    def authenticate(self, request):
        access_token = request.COOKIES.get("access_token")
        if access_token is None:
            return None

        request.META["HTTP_AUTHORIZATION"] = f"Bearer {access_token}"
        result = super().authenticate(request)
        if result is None:
            return None

        user, validated_token = result
        token_version = int(validated_token.get("pwd_ver", 0) or 0)
        if token_version != int(getattr(user, "password_version", 0) or 0):
            raise AuthenticationFailed("Session expired after password change.")
        return result
