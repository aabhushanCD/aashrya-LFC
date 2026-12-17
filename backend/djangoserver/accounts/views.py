from django.contrib.auth import get_user_model, authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .authentication import CookieJWTAuthentication



User = get_user_model()

# Helper function to create tokens and set cookies
def set_jwt_cookies(response, user):
    refresh = RefreshToken.for_user(user)
    response.set_cookie(
        key=settings.SIMPLE_JWT['AUTH_COOKIE'],
        value=str(refresh.access_token),
        httponly=True,
        
        secure=settings.SIMPLE_JWT['AUTH_COOKIE_SECURE'],
        samesite='Lax',
        path=settings.SIMPLE_JWT['AUTH_COOKIE_PATH'],
    )

    response.set_cookie(
        key=settings.SIMPLE_JWT['AUTH_COOKIE_REFRESH'],
        value=str(refresh),
        httponly=True,
        secure=settings.SIMPLE_JWT['AUTH_COOKIE_SECURE'],
        samesite='Lax',
        path=settings.SIMPLE_JWT['AUTH_COOKIE_PATH'],
    )
    return response


# --------------------- SIGN UP ---------------------
class RegisterView(APIView):
    def post(self, request):
        data = request.data
        phone = data.get('phone')
        email = data.get('email')
        name = data.get('name')
        password = data.get('password')
        role = data.get('role','careseeker')
        if not all([phone, email, name, password]):
            return Response({"error": "All fields are required"}, status=status.HTTP_400_BAD_REQUEST)

        # Admin accounts must be provisioned by an administrator, never self-registered.
        if role not in {"caretaker", "careseeker"}:
            return Response({"error": "Invalid role"}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(phone=phone).exists():
            return Response({"error": "Phone already exists"}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email=email).exists():
            return Response({"error": "Email already exists"}, status=status.HTTP_400_BAD_REQUEST)

        candidate = User(phone=phone, email=email, name=name, role=role)
        try:
            validate_password(password, user=candidate)
        except DjangoValidationError as exc:
            return Response(
                {"password": list(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.create_user(phone=phone, email=email, name=name, password=password, role=role) 
        user.save()

        if role == "caretaker":
            from caretakers.models import UserProfile

            UserProfile.objects.get_or_create(
                user=user,
                defaults={"hourly_rate": 0},
            )

        response = Response({"message": "User created successfully"}, status=status.HTTP_201_CREATED)
        response = set_jwt_cookies(response, user)
        return response


# --------------------- LOGIN ---------------------
class LoginView(APIView):
    def post(self, request):
        data = request.data
        phone = data.get('phone')
        password = data.get('password')

        user = authenticate( phone=phone, password=password)
        if not user:
            return Response({"error": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)

        response = Response(
            {
                "message": "Login successful",
                "user": {
                    "id": user.id,
                    "name": user.name,
                    "phone": user.phone,
                    "email": user.email,
                    "role": user.role,
                    "avatar_url": user.avatar_url,
                }
            },
            status=status.HTTP_200_OK
        )
        response = set_jwt_cookies(response, user)
        return response


# --------------------- REFRESH TOKEN ---------------------
class RefreshTokenView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        token = request.COOKIES.get(settings.SIMPLE_JWT['AUTH_COOKIE_REFRESH'])
        if not token:
            return Response(
                {"error": "Refresh token not found"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            refresh = RefreshToken(token)
            refresh.check_blacklist()
            user = User.objects.get(id=refresh["user_id"], is_active=True)
        except (TokenError, User.DoesNotExist, KeyError):
            return Response(
                {"error": "Invalid or expired refresh token"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            refresh.blacklist()
        except TokenError:
            pass

        response = Response({"message": "Token refreshed"}, status=status.HTTP_200_OK)
        return set_jwt_cookies(response, user)


# --------------------- LOGOUT ---------------------
class LogoutView(APIView):
    def post(self, request):
        token = request.COOKIES.get(settings.SIMPLE_JWT['AUTH_COOKIE_REFRESH'])
        if token:
            try:
                RefreshToken(token).blacklist()
            except TokenError:
                pass

        response = Response({"message": "Logged out successfully"}, status=status.HTTP_200_OK)
        response.delete_cookie(settings.SIMPLE_JWT['AUTH_COOKIE'])
        response.delete_cookie(settings.SIMPLE_JWT['AUTH_COOKIE_REFRESH'])
        return response


# --------------------- AUTH ME ---------------------
class AuthMeView(APIView):
    authentication_classes = [CookieJWTAuthentication] 
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({
            "id": user.id,
            "role":user.role,
            "phone": user.phone,
            "email": user.email,
            "name": user.name,
            "avatar_url": user.avatar_url,
        }, status=status.HTTP_200_OK)
        


