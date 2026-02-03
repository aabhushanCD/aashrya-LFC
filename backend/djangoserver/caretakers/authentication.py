from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


class CookieJWTAuthentication(BaseAuthentication):
    """
    Authenticate user using JWT stored in HttpOnly cookies
    """

    def authenticate(self, request):
        access_token = request.COOKIES.get(
            settings.SIMPLE_JWT.get("AUTH_COOKIE")
        )

        if not access_token:
            return None

        jwt_authenticator = JWTAuthentication()

        try:
            validated_token = jwt_authenticator.get_validated_token(access_token)
            user = jwt_authenticator.get_user(validated_token)
        except (InvalidToken, TokenError):
            raise AuthenticationFailed("Invalid or expired token")

        return (user, validated_token)
