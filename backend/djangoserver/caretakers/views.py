from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from django.contrib.auth import get_user_model

from .models import UserProfile
from .serializers import UserProfileSerializer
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
                    "is_active": user.is_active,
                    "joined_at": user.created_at,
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

    def get(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"error": "User not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        profile = (
            UserProfile.objects.filter(user=user)
            .select_related("location")
            .first()
        )

        data = {
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role,
                "status": user.status,
                "is_verified": user.is_verified,
                "is_active": user.is_active,
                "joined_at": user.created_at,
            },
            "profile": profile_payload(profile),
        }

        return Response(
            {
                "message": "User profile fetched successfully",
                "data": data,
            },
            status=status.HTTP_200_OK,
        )
