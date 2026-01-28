# views.py
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import CaretakerProfile
from django.contrib.auth import get_user_model
from .serializers import CaretakerProfileSerializer
from .permissions import IsAdminUserOnly
User = get_user_model()

class ProfileUpdate(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        user = request.user   
        try:
            profile = CaretakerProfile.objects.get(user=user)
        except CaretakerProfile.DoesNotExist:
            return Response(
                {"error": "Caretaker profile not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = CaretakerProfileSerializer(
            profile,
            data=request.data,
            partial=True   #  only fields sent will update
        )

        if serializer.is_valid():
            serializer.save()
            return Response(
                {
                    "message": "Profile updated successfully",
                    "user_id": user.id,
                    "data": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class GetMyProfile(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        try:
            profile = CaretakerProfile.objects.get(user=user)
        except CaretakerProfile.DoesNotExist:
            profile = None

        return Response({
            "user_id": user.id,
            "name": user.name,
            "email": user.email,
            "profile": {
                "location": profile.location if profile else None,
                "latitude": profile.latitude if profile else None,
                "longitude": profile.longitude if profile else None,
                "document": profile.document.url if profile and profile.document else None,
            }
        }, status=status.HTTP_200_OK)


class GetUserProfile(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        logged_user = request.user

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"error": "User not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            profile = CaretakerProfile.objects.get(user=user)
        except CaretakerProfile.DoesNotExist:
            profile = None

        is_own_profile = logged_user.id == user.id

        response = {
            "user_id": user.id,
            "name": user.name,
            "email": user.email if is_own_profile else None,
            "profile": {
                "location": profile.location if profile else None,
                "latitude": profile.latitude if profile else None,
                "longitude": profile.longitude if profile else None,
                "document": profile.document.url if is_own_profile and profile and profile.document else None,
            }
        }

        return Response(response, status=status.HTTP_200_OK)



class AdminGetAllUsersProfile(APIView):
    permission_classes = [IsAuthenticated, IsAdminUserOnly]

    def get(self, request):
        users = User.objects.all().select_related()

        data = []

        for user in users:
            profile = CaretakerProfile.objects.filter(user=user).first()

            data.append({
                "user_id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role,
                "profile": {
                    "location": profile.location if profile else None,
                    "latitude": profile.latitude if profile else None,
                    "longitude": profile.longitude if profile else None,
                    "document": profile.document.url if profile and profile.document else None,
                }
            })

        return Response(
            {
                "count": len(data),
                "users": data
            },
            status=status.HTTP_200_OK
        )
