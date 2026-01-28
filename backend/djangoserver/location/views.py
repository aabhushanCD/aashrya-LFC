# location/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Location
from .serializers import LocationSerializer

class UpdateLocationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        location, created = Location.objects.get_or_create(
            user=request.user,
            defaults={
            "latitude": request.data.get("latitude"),
            "longitude": request.data.get("longitude"),
            "address": request.data.get("address", "")
            }
            
        )

        serializer = LocationSerializer(
            location, data=request.data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)
