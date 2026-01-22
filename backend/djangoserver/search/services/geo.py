import math
from accounts.models import Location

def haversine(lat1, lon1, lat2, lon2):
    R = 6371  # km
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    delta_phi = math.radians(float(lat2) - float(lat1))
    delta_lambda = math.radians(float(lon2) - float(lon1))

    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2)
        * math.sin(delta_lambda / 2) ** 2
    )
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def get_user_location(user):
    return Location.objects.filter(user=user).first()


def filter_caretakers_by_distance(user, caretakers, max_distance_km):
    user_location = get_user_location(user)
    if not user_location:
        return []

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

        if distance <= max_distance_km:
            results.append((caretaker, round(distance, 2)))

    return results
