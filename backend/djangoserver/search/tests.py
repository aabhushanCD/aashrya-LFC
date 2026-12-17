from datetime import time

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Availability, User
from caretakers.models import UserProfile
from location.models import Location


class CaretakerSearchTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9844444401",
            email="seeker@search.test",
            name="Search Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9844444402",
            email="caretaker@search.test",
            name="Search Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        Location.objects.create(
            user=self.careseeker,
            latitude=27.7172,
            longitude=85.3240,
            address="Kathmandu",
        )
        Location.objects.create(
            user=self.caretaker,
            latitude=27.7200,
            longitude=85.3300,
            address="Kathmandu",
        )
        self.profile = UserProfile.objects.create(
            user=self.caretaker,
            hourly_rate=500,
            avg_rating=4.5,
            rating_count=2,
        )
        Availability.objects.create(
            caretaker=self.profile,
            day_of_week="monday",
            start_time=time(9, 0),
            end_time=time(17, 0),
        )
        self.client_seeker = APIClient()
        self.client_seeker.force_authenticate(user=self.careseeker)

    def test_search_returns_nearby_caretaker(self):
        response = self.client_seeker.get(
            "/api/search/caretakers/?day=monday&min_rating=4"
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(len(response.data), 1)
        result = response.data[0]
        self.assertEqual(result["caretaker_id"], self.caretaker.id)
        self.assertEqual(result["name"], self.caretaker.name)
        self.assertEqual(result["rating"], 4.5)
        self.assertEqual(result["address"], "Kathmandu")

    def test_rating_filter_uses_avg_rating(self):
        too_high = self.client_seeker.get(
            "/api/search/caretakers/?day=monday&min_rating=4.9"
        )
        self.assertEqual(too_high.status_code, 200)
        self.assertEqual(too_high.data, [])

    def test_availability_day_filter(self):
        other_day = self.client_seeker.get(
            "/api/search/caretakers/?day=tuesday"
        )
        self.assertEqual(other_day.status_code, 200)
        self.assertEqual(other_day.data, [])

        any_day = self.client_seeker.get(
            "/api/search/caretakers/?day=any"
        )
        self.assertEqual(any_day.status_code, 200)
        self.assertEqual(len(any_day.data), 1)

    def test_requires_location(self):
        user_without_location = User.objects.create_user(
            phone="9844444403",
            email="noloc@search.test",
            name="No Location",
            password="TestPass123!",
            role="careseeker",
        )
        client = APIClient()
        client.force_authenticate(user=user_without_location)
        response = client.get("/api/search/caretakers/?day=monday")
        self.assertEqual(response.status_code, 400)
