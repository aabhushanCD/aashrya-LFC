import logging

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle, UserRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .authentication import CookieJWTAuthentication
from .emails import (
    EmailDeliveryError,
    send_password_reset_email,
    send_verification_email,
)
from .lockout import (
    clear_failures,
    get_lockout_remaining,
    lockout_message,
    register_failure,
)
from .throttles import (
    LoginThrottle,
    PasswordResetThrottle,
    RegisterThrottle,
    ResendVerificationThrottle,
    VerifyEmailThrottle,
)
from .tokens import EmailTokenError, parse_email_verification_token

logger = logging.getLogger(__name__)

User = get_user_model()


# Helper function to create tokens and set cookies
def set_jwt_cookies(response, user):
    password_version = int(getattr(user, "password_version", 0) or 0)
    refresh = RefreshToken.for_user(user)
    refresh["pwd_ver"] = password_version
    access = refresh.access_token
    access["pwd_ver"] = password_version

    cookie_samesite = settings.SIMPLE_JWT.get("AUTH_COOKIE_SAMESITE", "Lax")
    response.set_cookie(
        key=settings.SIMPLE_JWT["AUTH_COOKIE"],
        value=str(access),
        httponly=True,
        secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
        samesite=cookie_samesite,
        path=settings.SIMPLE_JWT["AUTH_COOKIE_PATH"],
    )
    response.set_cookie(
        key=settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"],
        value=str(refresh),
        httponly=True,
        secure=settings.SIMPLE_JWT["AUTH_COOKIE_SECURE"],
        samesite=cookie_samesite,
        path=settings.SIMPLE_JWT["AUTH_COOKIE_PATH"],
    )
    return response


def revoke_user_sessions(user):
    """Blacklist every outstanding refresh token for the user."""
    from rest_framework_simplejwt.token_blacklist.models import (
        BlacklistedToken,
        OutstandingToken,
    )

    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


def _clear_auth_cookies(response):
    response.delete_cookie(settings.SIMPLE_JWT["AUTH_COOKIE"])
    response.delete_cookie(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"])
    return response


# --------------------- SIGN UP ---------------------
class RegisterView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [AnonRateThrottle, RegisterThrottle]

    def post(self, request):
        data = request.data
        phone = (data.get("phone") or "").strip()
        email = (data.get("email") or "").strip()
        name = (data.get("name") or "").strip()
        password = data.get("password")
        role = data.get("role", "careseeker")
        if not all([phone, email, name, password]):
            return Response(
                {"error": "All fields are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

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
            return Response({"password": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            phone=phone,
            email=email,
            name=name,
            password=password,
            role=role,
            email_verified=False,
        )

        if role == "caretaker":
            from caretakers.models import UserProfile

            UserProfile.objects.get_or_create(
                user=user,
                defaults={"hourly_rate": 0},
            )

        try:
            send_verification_email(user)
        except EmailDeliveryError:
            logger.exception("Failed to send verification email for user %s", user.pk)

        return Response(
            {"message": "Account created. Check your email to verify your account."},
            status=status.HTTP_201_CREATED,
        )


# --------------------- LOGIN ---------------------
class LoginView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [AnonRateThrottle, LoginThrottle]

    def post(self, request):
        data = request.data
        phone = (data.get("phone") or "").strip()
        password = data.get("password") or ""
        if not phone or not password:
            return Response(
                {"error": "Phone and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        remaining = get_lockout_remaining(phone)
        if remaining:
            return Response(
                {
                    "error": lockout_message(remaining),
                    "retry_after": remaining,
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
                headers={"Retry-After": str(remaining)},
            )

        user = authenticate(request=request, phone=phone, password=password)
        if not user:
            register_failure(phone)
            remaining = get_lockout_remaining(phone)
            if remaining:
                return Response(
                    {
                        "error": lockout_message(remaining),
                        "retry_after": remaining,
                    },
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                    headers={"Retry-After": str(remaining)},
                )
            return Response({"error": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.email_verified:
            clear_failures(phone)
            return Response(
                {
                    "error": "Please verify your email before signing in.",
                    "code": "email_not_verified",
                    "email": user.email,
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        clear_failures(phone)
        response = Response(
            {
                "message": "Login successful",
                "user": {
                    "id": user.id,
                    "name": user.name,
                    "phone": user.phone,
                    "email": user.email,
                    "role": user.role,
                    "email_verified": user.email_verified,
                    "avatar_url": user.avatar_url,
                },
            },
            status=status.HTTP_200_OK,
        )
        return set_jwt_cookies(response, user)


# --------------------- REFRESH TOKEN ---------------------
class RefreshTokenView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        token = request.COOKIES.get(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"])
        if not token:
            return Response(
                {"error": "Refresh token not found"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            refresh = RefreshToken(token)
            refresh.check_blacklist()
            user = User.objects.get(id=refresh["user_id"], is_active=True)
            token_version = int(refresh.get("pwd_ver", 0) or 0)
            if token_version != int(user.password_version or 0):
                raise TokenError("Token invalidated by password change.")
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
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        token = request.COOKIES.get(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"])
        if token:
            try:
                RefreshToken(token).blacklist()
            except TokenError:
                pass

        response = Response({"message": "Logged out successfully"}, status=status.HTTP_200_OK)
        return _clear_auth_cookies(response)


# --------------------- AUTH ME ---------------------
class AuthMeView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response(
            {
                "id": user.id,
                "role": user.role,
                "phone": user.phone,
                "email": user.email,
                "name": user.name,
                "email_verified": user.email_verified,
                "avatar_url": user.avatar_url,
            },
            status=status.HTTP_200_OK,
        )


# --------------------- EMAIL VERIFICATION ---------------------
class VerifyEmailView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [AnonRateThrottle, VerifyEmailThrottle]

    def post(self, request):
        token = (request.data.get("token") or "").strip()
        if not token:
            return Response(
                {"error": "Verification token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload = parse_email_verification_token(token)
        except EmailTokenError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(
            pk=payload.get("uid"),
            email__iexact=payload.get("email"),
        ).first()
        if not user:
            return Response(
                {"error": "Verification link is invalid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.email_verified:
            user.email_verified = True
            user.email_verified_at = timezone.now()
            update_fields = ["email_verified", "email_verified_at"]
            if user.status == "pending":
                user.status = "active"
                update_fields.append("status")
            user.save(update_fields=update_fields)

        return Response(
            {"message": "Email verified. You can now sign in."},
            status=status.HTTP_200_OK,
        )


class ResendVerificationView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [AnonRateThrottle, ResendVerificationThrottle]

    def post(self, request):
        email = (request.data.get("email") or "").strip()
        if not email:
            return Response(
                {"error": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        if user and not user.email_verified:
            try:
                send_verification_email(user)
            except EmailDeliveryError:
                logger.exception("Failed to resend verification email for user %s", user.pk)

        return Response(
            {
                "message": "If an unverified account exists for that email, a verification link has been sent."
            },
            status=status.HTTP_200_OK,
        )


# --------------------- PASSWORD RESET / CHANGE ---------------------
class PasswordResetRequestView(APIView):
    authentication_classes = []
    permission_classes = []
    throttle_classes = [AnonRateThrottle, PasswordResetThrottle]

    def post(self, request):
        email = (request.data.get("email") or "").strip()
        if not email:
            return Response(
                {"error": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            try:
                send_password_reset_email(user)
            except EmailDeliveryError:
                logger.exception("Failed to send password reset email for user %s", user.pk)

        return Response(
            {
                "message": "If an account exists for that email, a password reset link has been sent."
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        uid_b64 = request.data.get("uid") or ""
        token = request.data.get("token") or ""
        new_password = request.data.get("new_password") or ""
        if not all([uid_b64, token, new_password]):
            return Response(
                {"error": "uid, token, and new_password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid_b64))
            user = User.objects.get(pk=int(user_id), is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist, DjangoValidationError):
            user = None

        if not user or not default_token_generator.check_token(user, token):
            return Response(
                {"error": "This password reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            return Response({"password": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.password_version = int(user.password_version or 0) + 1
        user.password_changed_at = timezone.now()
        user.save(update_fields=["password", "password_version", "password_changed_at"])
        revoke_user_sessions(user)

        return Response(
            {"message": "Password has been reset. You can now sign in."},
            status=status.HTTP_200_OK,
        )


class ChangePasswordView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]
    throttle_classes = [UserRateThrottle, ScopedRateThrottle]
    throttle_scope = "change_password"

    def post(self, request):
        current_password = request.data.get("current_password") or ""
        new_password = request.data.get("new_password") or ""
        if not current_password or not new_password:
            return Response(
                {"error": "current_password and new_password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not request.user.check_password(current_password):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if current_password == new_password:
            return Response(
                {"error": "New password must be different from your current password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, user=request.user)
        except DjangoValidationError as exc:
            return Response({"password": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        user.set_password(new_password)
        user.password_version = int(user.password_version or 0) + 1
        user.password_changed_at = timezone.now()
        user.save(update_fields=["password", "password_version", "password_changed_at"])
        revoke_user_sessions(user)

        response = Response(
            {"message": "Password changed. Please sign in again."},
            status=status.HTTP_200_OK,
        )
        return _clear_auth_cookies(response)
