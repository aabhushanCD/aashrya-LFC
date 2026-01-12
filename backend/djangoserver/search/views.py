from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from accounts.models import User, Location
from caretakers.models import CaretakerProfile
from .serializers import LocationSerializer
import math

# ===== Haversine function for distance calculation =====
def haversine(lat1, lon1, lat2, lon2):
    R = 6371  #Radius of Earth in km
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    delta_phi = math.radians(float(lat2) - float(lat1))
    delta_lambda = math.radians(float(lon2) - float(lon1))
    a = math.sin(delta_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

# ===== Search caretakers by location =====
class CaretakerSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Get current user location
        user_location = Location.objects.filter(user=request.user).first()
        if not user_location:
            return Response({"error": "Your location is not set"}, status=400)

        max_distance = float(request.GET.get("max_distance", 50))  # default 50 km

        # Get all caretakers
        caretakers = CaretakerProfile.objects.all()
        results = []

        for caretaker in caretakers:
            caretaker_location = Location.objects.filter(user=caretaker.user).first()
            if not caretaker_location:
                continue

            distance = haversine(
                user_location.latitude,
                user_location.longitude,
                caretaker_location.latitude,
                caretaker_location.longitude
            )

            if distance > max_distance:
                continue

            results.append({
                "id": str(caretaker.caretaker_id),
                "name": caretaker.user.name,
                "skills": getattr(caretaker, "skills", ""),
                "rating": getattr(caretaker, "rating", 0),
                "distance_km": round(distance, 2),
                "address": caretaker_location.address
            })

        results = sorted(results, key=lambda x: x["distance_km"])
        return Response({"caretakers": results})

# ===== Update user's own location =====
class UpdateLocationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Get or create the location record for this user
        location, _ = Location.objects.get_or_create(user=request.user)

        serializer = LocationSerializer(location, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response({"success": True, "location": serializer.data})
        return Response(serializer.errors, status=400)
