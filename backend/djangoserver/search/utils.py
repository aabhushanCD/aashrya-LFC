from location.utils import haversine
from location.models import Location

def filter_by_distance(qs, user, radius_km=20):
    """
    Annotate each object with distance from user and filter by radius.
    Returns a list of dicts with distance included.
    """
    user_location = Location.objects.filter(user=user).first()
    if not user_location:
        return []

    results = []
    for caretaker in qs:
        caretaker_location = Location.objects.filter(user=caretaker.user).first()
        if not caretaker_location:
            continue

        distance = haversine(
            user_location.latitude,
            user_location.longitude,
            caretaker_location.latitude,
            caretaker_location.longitude
        )

        if distance > radius_km:
            continue

        results.append({
            "caretaker_id": caretaker.caretaker_id,
            "name": caretaker.user.name,
            "rating": caretaker.rating,
            "hourly_rate": caretaker.hourly_rate,
            "distance_km": round(distance, 2),
            "address": caretaker_location.address
        })

    
    results.sort(key=lambda x: x["distance_km"])
    return results
