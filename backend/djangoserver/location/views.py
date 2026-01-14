# from rest_framework.views import APIView
# from rest_framework.response import Response
# from rest_framework.permissions import IsAuthenticated
# from rest_framework import status

# from accounts.models import CaretakerProfile, Availability
# from location.models import Location
# from .serializers import LocationSerializer
# from .utils import haversine
# from datetime import datetime


# class SetLocationView(APIView):
#     """
#     Allows BOTH caretakers and careseekers to set/update their location
#     """
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         location, _ = Location.objects.get_or_create(user=request.user)

#         serializer = LocationSerializer(location, data=request.data)
#         serializer.is_valid(raise_exception=True)
#         serializer.save()

#         return Response(serializer.data, status=status.HTTP_200_OK)


# class NearbyCaretakersView(APIView):
#     """
#     Careseeker searches caretakers based on:
#     - Location proximity
#     - Availability (day & optional time)
#     """
#     permission_classes = [IsAuthenticated]

#     def get(self, request):
#         user_location = Location.objects.filter(user=request.user).first()
#         if not user_location:
#             return Response(
#                 {"error": "Please set your location first"},
#                 status=status.HTTP_400_BAD_REQUEST
#             )

#         radius = float(request.query_params.get("radius", 10))
#         day = request.query_params.get(
#             "day",
#             datetime.now().strftime("%A").lower()
#         )
#         time_str = request.query_params.get("time")
#         search_time = (
#             datetime.strptime(time_str, "%H:%M").time()
#             if time_str else None
#         )

#         caretakers = (
#             CaretakerProfile.objects
#             .select_related("user")
#             .prefetch_related("availabilities", "user__locations")
#         )

#         results = []

#         for caretaker in caretakers:

#             caretaker_location: Location | None = Location.objects.filter(
#                 user=caretaker.user
#             ).first()

#             if caretaker_location is None:
#                 continue

#             distance = haversine(
#                 float(user_location.latitude),
#                 float(user_location.longitude),
#                 float(caretaker_location.latitude),
#                 float(caretaker_location.longitude)
#             )

#             if distance > radius:
#                 continue

#             availability_qs = Availability.objects.filter(
#                 caretaker=caretaker,
#                 day_of_week=day
#             )

#             if search_time:
#                 availability_qs = availability_qs.filter(
#                     start_time__lte=search_time,
#                     end_time__gte=search_time
#                 )

#             if not availability_qs.exists():
#                 continue

#             results.append({
#                 "caretaker_id": caretaker.caretaker_id,
#                 "name": caretaker.user.name,
#                 "address": caretaker_location.city,
#                 "distance_km": round(distance, 2),
#             })


#         #closest first
#         results.sort(key=lambda x: x["distance_km"])

#         return Response(results, status=status.HTTP_200_OK)

# location/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Location
from .serializers import LocationSerializer

class UpdateLocationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        location, _ = Location.objects.get_or_create(
            user=request.user
        )

        serializer = LocationSerializer(
            location, data=request.data
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)
