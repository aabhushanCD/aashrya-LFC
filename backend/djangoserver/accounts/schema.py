from drf_spectacular.extensions import OpenApiAuthenticationExtension
from drf_spectacular.openapi import AutoSchema
from drf_spectacular.types import OpenApiTypes


class AashryaAutoSchema(AutoSchema):
    """Fall back to a free-form object when an APIView has no serializer metadata."""

    def _view_has_serializer(self) -> bool:
        view = self.view
        return bool(
            callable(getattr(view, "get_serializer", None))
            or callable(getattr(view, "get_serializer_class", None))
            or hasattr(view, "serializer_class")
        )

    def get_request_serializer(self):
        if not self._view_has_serializer():
            return OpenApiTypes.OBJECT
        return super().get_request_serializer()

    def get_response_serializers(self):
        if not self._view_has_serializer():
            return OpenApiTypes.OBJECT
        return super().get_response_serializers()


class CookieJWTAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = "accounts.authentication.CookieJWTAuthentication"
    name = "cookieAuth"

    def get_security_definition(self, auto_schema):
        return {
            "type": "apiKey",
            "in": "cookie",
            "name": "access_token",
            "description": "JWT access token stored in the HttpOnly access_token cookie.",
        }
