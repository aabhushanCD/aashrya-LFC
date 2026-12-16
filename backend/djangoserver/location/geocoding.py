import os

import requests


class GeocodingError(Exception):
    """Raised when reverse geocoding cannot produce an address."""


def _first(address, keys):
    for key in keys:
        value = (address.get(key) or "").strip()
        if value:
            return value
    return ""


def reverse_geocode(latitude, longitude):
    """Resolve coordinates into a concise human-readable address using Nominatim."""
    url = os.getenv("GEOCODING_API_URL", "https://nominatim.openstreetmap.org/reverse")
    user_agent = os.getenv(
        "GEOCODING_USER_AGENT",
        "AashryaCareMarketplace/1.0 (local development)",
    )

    try:
        response = requests.get(
            url,
            params={
                "lat": latitude,
                "lon": longitude,
                "format": "jsonv2",
                "addressdetails": 1,
                "zoom": 18,
                "accept-language": "en",
            },
            headers={"User-Agent": user_agent, "Accept": "application/json"},
            timeout=6,
        )
        response.raise_for_status()
        data = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise GeocodingError("Address lookup service is unavailable.") from exc

    if data.get("error"):
        raise GeocodingError("No address was found for these coordinates.")

    components = data.get("address") or {}
    area = _first(
        components,
        [
            "suburb",
            "neighbourhood",
            "quarter",
            "residential",
            "village",
            "hamlet",
            "road",
        ],
    )
    city = _first(
        components,
        ["city", "town", "municipality", "county"],
    )
    district = _first(components, ["state_district", "county"])
    state = _first(components, ["state", "province", "region"])

    parts = []
    for value in (area, city, district, state):
        if value and value not in parts:
            parts.append(value)

    display_name = (data.get("display_name") or "").strip()
    address = ", ".join(parts) or display_name
    if not address:
        raise GeocodingError("No address was found for these coordinates.")

    return {
        "latitude": float(latitude),
        "longitude": float(longitude),
        "address": address,
        "area": area or None,
        "city": city or None,
        "district": district or None,
        "state": state or None,
        "display_name": display_name or address,
    }
