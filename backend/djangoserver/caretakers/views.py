from django.db import transaction
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser

from django.contrib.auth import get_user_model

from .models import UserProfile
from .serializers import AvailabilitySerializer, UserProfileSerializer
from .permissions import IsAdminUserOnly
from .authentication import CookieJWTAuthentication

User = get_user_model()


def profile_payload(profile):
    """Serialize a UserProfile without assuming fields the model does not have."""
    if not profile:
        return None

    location = profile.location
    return {
        "experience_years": profile.experience_years,
        "certifications": profile.certifications,
        "bio": profile.bio,
        "hourly_rate": profile.hourly_rate,
        "avg_rating": profile.avg_rating,
        "rating_count": profile.rating_count,
        "verification_status": profile.verification_status,
        "location": (
            {
                "address": location.address,
                "latitude": location.latitude,
                "longitude": location.longitude,
            }
            if location
            else None
        ),
    }


def get_or_create_profile(user):
    profile, _ = UserProfile.objects.get_or_create(
        user=user,
        defaults={"hourly_rate": 0},
    )
    return UserProfile.objects.select_related("location").get(pk=profile.pk)


# ------------------ UPDATE MY PROFILE ------------------
class ProfileUpdate(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def put(self, request):
        profile = get_or_create_profile(request.user)

        serializer = UserProfileSerializer(
            profile,
            data=request.data,
            partial=True,
        )

        if serializer.is_valid():
            serializer.save()
            profile.refresh_from_db()
            return Response(
                {
                    "message": "Profile updated successfully",
                    "profile": profile_payload(profile),
                },
                status=status.HTTP_200_OK,
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ------------------ MY PROFILE PHOTO ------------------
class UpdateAvatarView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    MAX_AVATAR_SIZE = 5 * 1024 * 1024
    ALLOWED_AVATAR_TYPES = {"image/jpeg", "image/png"}

    def post(self, request):
        file = request.FILES.get("file")
        if not file:
            return Response(
                {"error": "file is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if file.size > self.MAX_AVATAR_SIZE:
            return Response(
                {"error": "Profile photo must be 5 MB or smaller"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if file.content_type not in self.ALLOWED_AVATAR_TYPES:
            return Response(
                {"error": "Only JPG and PNG files are supported"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from utils.cloudinaryService import upload_file

        try:
            upload = upload_file(
                file=file,
                folder="avatars",
                resource_type="image",
            )
        except Exception as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        request.user.avatar_url = upload["url"]
        request.user.save(update_fields=["avatar_url"])

        return Response(
            {
                "message": "Profile photo updated successfully",
                "avatar_url": request.user.avatar_url,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        request.user.avatar_url = ""
        request.user.save(update_fields=["avatar_url"])
        return Response(
            {
                "message": "Profile photo removed",
                "avatar_url": "",
            },
            status=status.HTTP_200_OK,
        )


# ------------------ MY AVAILABILITY ------------------
class MyAvailabilityView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def _slots_response(self, profile, response_status=status.HTTP_200_OK):
        slots = profile.availabilities.all().order_by("day_of_week", "start_time")
        return Response(
            AvailabilitySerializer(slots, many=True).data,
            status=response_status,
        )

    def get(self, request):
        if request.user.role != "caretaker":
            return Response(
                {"error": "Only caretakers can manage availability."},
                status=status.HTTP_403_FORBIDDEN,
            )
        profile = get_or_create_profile(request.user)
        return self._slots_response(profile)

    def put(self, request):
        if request.user.role != "caretaker":
            return Response(
                {"error": "Only caretakers can manage availability."},
                status=status.HTTP_403_FORBIDDEN,
            )

        from accounts.models import Availability

        if not isinstance(request.data, list):
            return Response(
                {"error": "Expected a list of availability slots."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = AvailabilitySerializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)

        seen = set()
        for item in serializer.validated_data:
            key = (item["day_of_week"], item["start_time"])
            if key in seen:
                return Response(
                    {"error": "Duplicate availability slot for this day and start time."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            seen.add(key)

        profile = get_or_create_profile(request.user)
        with transaction.atomic():
            profile.availabilities.all().delete()
            Availability.objects.bulk_create(
                [
                    Availability(caretaker=profile, **item)
                    for item in serializer.validated_data
                ]
            )

        return self._slots_response(profile)


# ------------------ GET MY PROFILE ------------------
class GetMyProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        profile = (
            UserProfile.objects.filter(user=user)
            .select_related("location")
            .first()
        )

        return Response(
            {
                "user_id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role,
                "status": user.status,
                "is_verified": user.is_verified,
                "email_verified": user.email_verified,
                "avatar_url": user.avatar_url,
                "profile": profile_payload(profile),
            },
            status=status.HTTP_200_OK,
        )


# ------------------ GET SINGLE USER PROFILE ------------------
class GetUserProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        from applications.models import Application
        from location.models import Location
        from vacancy.models import Vacancy

        logged_user = request.user

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "User not found"}, status=404)

        profile = (
            UserProfile.objects.filter(user=user)
            .select_related("location")
            .first()
        )
        is_own_profile = logged_user.id == user.id
        can_see_contact = is_own_profile or logged_user.role == "admin"
        payload = profile_payload(profile)

        fallback_location = Location.objects.filter(user=user).first()
        location = fallback_location or (profile.location if profile else None)

        stats = {}
        if user.role == "careseeker":
            vacancies = Vacancy.objects.filter(posted_by=user)
            stats = {
                "vacancies_posted": vacancies.count(),
                "open_vacancies": vacancies.filter(status="open").count(),
                "applications_received": Application.objects.filter(
                    vacancy__posted_by=user
                ).count(),
            }
        elif user.role == "caretaker":
            applications = Application.objects.filter(caretaker=user)
            stats = {
                "applications_submitted": applications.count(),
                "applications_accepted": applications.filter(
                    status="accepted"
                ).count(),
            }

        return Response(
            {
                "user_id": user.id,
                "name": user.name,
                "role": user.role,
                "joined_at": user.created_at,
                "is_own_profile": is_own_profile,
                "avatar_url": user.avatar_url,
                "email": user.email if can_see_contact else None,
                "phone": user.phone if can_see_contact else None,
                "profile": payload,
                "location": (
                    {
                        "address": location.address,
                        "latitude": location.latitude,
                        "longitude": location.longitude,
                    }
                    if location
                    else None
                ),
                "stats": stats,
            },
            status=status.HTTP_200_OK,
        )


# ------------------ ADMIN: GET ALL USER PROFILES ------------------
class AdminGetAllUsersProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAdminUserOnly]

    def get(self, request):
        users = User.objects.all().order_by("-created_at")
        data = []

        for user in users:
            profile = (
                UserProfile.objects.filter(user=user)
                .select_related("location")
                .first()
            )
            data.append(
                {
                    "user_id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "phone": user.phone,
                    "status": user.status,
                    "is_verified": user.is_verified,
                    "email_verified": user.email_verified,
                    "is_active": user.is_active,
                    "joined_at": user.created_at,
                    "avatar_url": user.avatar_url,
                    "profile": profile_payload(profile),
                }
            )

        return Response(
            {"count": len(data), "total": len(data), "users": data},
            status=status.HTTP_200_OK,
        )


class AdminGetSingleUserProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAdminUserOnly]

    def _serialize(self, user):
        profile = (
            UserProfile.objects.filter(user=user)
            .select_related("location")
            .first()
        )
        return {
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role,
                "status": user.status,
                "is_verified": user.is_verified,
                "email_verified": user.email_verified,
                "is_active": user.is_active,
                "joined_at": user.created_at,
                "avatar_url": user.avatar_url,
            },
            "profile": profile_payload(profile),
        }

    def get(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"error": "User not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "message": "User profile fetched successfully",
                "data": self._serialize(user),
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request, user_id):
        from accounts.models import AdminActionLog

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"error": "User not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        action = request.data.get("action")
        if action not in {"suspend", "reactivate", "verify", "unverify"}:
            return Response(
                {"error": "Invalid action."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if action == "suspend":
            if user.id == request.user.id:
                return Response(
                    {"error": "You cannot suspend your own account."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if user.role == "admin":
                return Response(
                    {"error": "Admin accounts cannot be suspended."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.status = "suspended"
            user.is_active = False
            user.save(update_fields=["status", "is_active"])
            AdminActionLog.objects.create(
                admin=request.user,
                action_type="user_suspend",
                target_entity=str(user.id),
            )
            message = "User account suspended."

        elif action == "reactivate":
            user.status = "active"
            user.is_active = True
            user.save(update_fields=["status", "is_active"])
            AdminActionLog.objects.create(
                admin=request.user,
                action_type="user_suspend",
                target_entity=str(user.id),
            )
            message = "User account reactivated."

        elif action == "verify":
            profile = UserProfile.objects.filter(user=user).first()
            user.is_verified = True
            if user.status == "pending":
                user.status = "active"
            user.save(update_fields=["is_verified", "status"])
            if profile:
                profile.verification_status = "verified"
                profile.save(update_fields=["verification_status"])
            AdminActionLog.objects.create(
                admin=request.user,
                action_type="user_verify",
                target_entity=str(user.id),
            )
            message = "User marked as verified."

        else:  # unverify
            profile = UserProfile.objects.filter(user=user).first()
            user.is_verified = False
            user.save(update_fields=["is_verified"])
            if profile and profile.verification_status == "verified":
                profile.verification_status = "pending"
                profile.save(update_fields=["verification_status"])
            AdminActionLog.objects.create(
                admin=request.user,
                action_type="user_verify",
                target_entity=str(user.id),
            )
            message = "User verification removed."

        return Response(
            {
                "message": message,
                "data": self._serialize(user),
            },
            status=status.HTTP_200_OK,
        )
