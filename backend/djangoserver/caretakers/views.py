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


# ------------------ UPDATE MY PROFILE ------------------
class ProfileUpdate(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def put(self, request):
        user = request.user

        try:
            profile = UserProfile.objects.get(user=user)
        except UserProfile.DoesNotExist:
            return Response(
                {"error": "Profile not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = UserProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(
                {
                    "message": "Profile updated successfully",
                    "data": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ------------------ GET MY PROFILE ------------------
class GetMyProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        profile = UserProfile.objects.filter(user=user).select_related("location").first()

        return Response(
            {
                "user_id": user.id,
                "name": user.name,
                "email": user.email,
                "profile": {
                    "location": profile.location.name if profile and profile.location else None,
                    "latitude": profile.location.latitude if profile and profile.location else None,
                    "longitude": profile.location.longitude if profile and profile.location else None,
                    "experience_years": profile.experience_years if profile else None,
                    "certifications": profile.certifications if profile else None,
                    "hourly_rate": profile.hourly_rate if profile else None,
                    "verification_status": profile.verification_status if profile else None,
                },
            },
            status=status.HTTP_200_OK,
        )

# ------------------ GET SINGLE USER PROFILE ------------------
class GetUserProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        logged_user = request.user

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "User not found"}, status=404)

        profile = UserProfile.objects.filter(user=user).select_related("location").first()

        is_own_profile = logged_user.id == user.id

        return Response(
            {
                "user_id": user.id,
                "name": user.name,
                "email": user.email if is_own_profile else None,
                "profile": {
                    "location": profile.location.name if profile and profile.location else None,
                    "latitude": profile.location.latitude if profile and profile.location else None,
                    "longitude": profile.location.longitude if profile and profile.location else None,
                    "experience_years": profile.experience_years if profile else None,
                    "certifications": profile.certifications if profile else None,
                    "hourly_rate": profile.hourly_rate if profile else None,
                },
            },
            status=status.HTTP_200_OK,
        )


# ------------------ ADMIN: GET ALL USER PROFILES ------------------
class AdminGetAllUsersProfile(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAdminUserOnly]

    def get(self, request):
        users = User.objects.all()

        data = []

        for user in users:
            profile = UserProfile.objects.filter(user=user).select_related("location").first()

            data.append(
                {
                    "user_id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "phone": user.phone,
                    "profile": {
                        "location": profile.location.name if profile and profile.location else None,
                        "latitude": profile.location.latitude if profile and profile.location else None,
                        "longitude": profile.location.longitude if profile and profile.location else None,
                        "experience_years": profile.experience_years if profile else None,
                        "hourly_rate": profile.hourly_rate if profile else None,
                        "verification_status": profile.verification_status if profile else None,
                    },
                }
            )

        return Response(
            {"count": len(data), "users": data},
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
                status=status.HTTP_404_NOT_FOUND
            )

        profile = UserProfile.objects.filter(user=user).select_related("location").first()

        data = {
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role,
                "is_active": user.is_active,
            },
            "profile": None
        }

        if profile:
            data["profile"] = {
                "experience_years": profile.experience_years,
                "certifications": profile.certifications,
                "bio": profile.bio,
                "hourly_rate": profile.hourly_rate,
                "avg_rating": profile.avg_rating,
                "rating_count": profile.rating_count,
                "verification_status": profile.verification_status,
                "location": {
                    "name": profile.location.name if profile.location else None,
                    "latitude": profile.location.latitude if profile.location else None,
                    "longitude": profile.location.longitude if profile.location else None,
                } if profile.location else None
            }

        return Response(
            {
                "message": "User profile fetched successfully",
                "data": data
            },
            status=status.HTTP_200_OK
        )