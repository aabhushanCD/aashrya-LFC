from rest_framework_simplejwt.authentication import JWTAuthentication

class CookieJWTAuthentication(JWTAuthentication):
    """
    Reads JWT from cookies instead of Authorization header.
    """
    def authenticate(self, request):
        access_token = request.COOKIES.get('access_token')  # Cookie name for access token
        if access_token is None:
            return None  # no token found, will return 401

        # Temporarily replace the header with the cookie value
        request.META['HTTP_AUTHORIZATION'] = f'Bearer {access_token}'
        return super().authenticate(request)
