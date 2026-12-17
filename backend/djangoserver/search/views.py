
# search/views.py
from django.db.models.manager import BaseManager
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from datetime import datetime

from caretakers.models import UserProfile
from location.models import Location
from location.utils import haversine

from .filters import (
    filter_by_availability,
    filter_by_salary,
    filter_by_rating
)
from .serializers import CaretakerSearchResultSerializer


class CaretakerSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        user_location = Location.objects.filter(
            user=user
        ).first()

        if not user_location:
            return Response(
                {"error": "Please set your location first"},
                status=400
            )

        # ---------------- Query Params ----------------
        radius = float(request.GET.get("radius", 20))
        min_rate = request.GET.get("min_rate")
        max_rate = request.GET.get("max_rate")
        min_rating = request.GET.get("min_rating")
        requested_day = request.GET.get("day")
        if requested_day is None:
            day = datetime.now().strftime("%A").lower()
        elif requested_day.strip().lower() in {"", "any"}:
            day = None
        else:
            day = requested_day.strip().lower()
        time_str = request.GET.get("time")
        search_time = (
            datetime.strptime(time_str, "%H:%M").time()
            if time_str else None
        )

        # ---------------- Base Query ----------------
        caretakers: BaseManager[UserProfile] = (
            UserProfile.objects
            .select_related("user")
            .prefetch_related("availabilities")
        )

        # ---------------- Filters ----------------
        caretakers = filter_by_salary(
            caretakers,
            min_rate,
            max_rate
        )

        caretakers = filter_by_rating(
            caretakers,
            min_rating
        )

        caretakers = filter_by_availability(
            caretakers,
            day,
            search_time
        )

        # ---------------- Distance Filter ----------------
        results = []

        for caretaker in caretakers:
            caretaker_location = Location.objects.filter(
                user=caretaker.user
            ).first()

            if not caretaker_location:
                continue

            distance = haversine(
                user_location.latitude,
                user_location.longitude,
                caretaker_location.latitude,
                caretaker_location.longitude
            )

            if distance > radius:
                continue

            results.append({
                "caretaker_id": caretaker.user_id,
                "name": caretaker.user.name,
                "rating": caretaker.avg_rating,
                "hourly_rate": caretaker.hourly_rate,
                "distance_km": round(distance, 2),
                "address": caretaker_location.address,
                "avatar_url": caretaker.user.avatar_url,
            })

        # Sort nearest first
        results.sort(key=lambda x: x["distance_km"])

        serializer = CaretakerSearchResultSerializer(
            results,
            many=True
        )

        return Response(serializer.data)
