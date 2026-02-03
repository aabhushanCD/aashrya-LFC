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

        profile = UserProfile.objects.filter(user=user).first()

        return Response(
            {
                "user_id": user.id,
                "name": user.name,
                "email": user.email,
                "profile": {
                    "location": profile.location if profile else None,
                    "latitude": profile.latitude if profile else None,
                    "longitude": profile.longitude if profile else None,
                    "document": profile.document.url if profile and profile.document else None,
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

        profile = UserProfile.objects.filter(user=user).first()

        is_own_profile = logged_user.id == user.id

        return Response(
            {
                "user_id": user.id,
                "name": user.name,
                "email": user.email if is_own_profile else None,
                "profile": {
                    "location": profile.location if profile else None,
                    "latitude": profile.latitude if profile else None,
                    "longitude": profile.longitude if profile else None,
                    "document": profile.document.url
                    if is_own_profile and profile and profile.document
                    else None,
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
            profile = UserProfile.objects.filter(user=user).first()

            data.append(
                {
                    "user_id": user.id,
                    "name": user.name,
                    "email": user.email,
                    "role": user.role,
                    "phone":user.phone,
                    "profile": {
                        "location": profile.location if profile else None,
                        "latitude": profile.latitude if profile else None,
                        "longitude": profile.longitude if profile else None,
                        "document": profile.document.url if profile and profile.document else None,
                    },
                }
            )

        return Response(
            {"count": len(data), "users": data},
            status=status.HTTP_200_OK,
        )
