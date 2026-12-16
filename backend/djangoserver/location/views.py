from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .geocoding import GeocodingError, reverse_geocode
from .models import Location
from .serializers import LocationSerializer


def _parse_coordinates(request):
    try:
        latitude = float(request.query_params.get("latitude"))
        longitude = float(request.query_params.get("longitude"))
    except (TypeError, ValueError):
        return None, None, "latitude and longitude must be valid numbers."

    if not -90 <= latitude <= 90:
        return None, None, "latitude must be between -90 and 90."
    if not -180 <= longitude <= 180:
        return None, None, "longitude must be between -180 and 180."

    return latitude, longitude, None


class ResolveLocationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        latitude, longitude, error = _parse_coordinates(request)
        if error:
            return Response({"error": error}, status=status.HTTP_400_BAD_REQUEST)

        try:
            resolved = reverse_geocode(latitude, longitude)
        except GeocodingError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(resolved, status=status.HTTP_200_OK)


class UpdateLocationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LocationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = dict(serializer.validated_data)

        if not (payload.get("address") or "").strip():
            try:
                resolved = reverse_geocode(
                    payload["latitude"],
                    payload["longitude"],
                )
                payload["address"] = resolved["address"]
            except GeocodingError:
                # Coordinates can still be saved; the user can provide an address manually.
                pass

        location, _ = Location.objects.update_or_create(
            user=request.user,
            defaults=payload,
        )

        if request.user.role == "caretaker":
            from caretakers.models import UserProfile

            profile, _ = UserProfile.objects.get_or_create(
                user=request.user,
                defaults={"hourly_rate": 0},
            )
            if profile.location_id != location.id:
                profile.location = location
                profile.save(update_fields=["location"])

        return Response(
            LocationSerializer(location).data,
            status=200,
        )
