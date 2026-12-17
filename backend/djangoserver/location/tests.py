from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from caretakers.models import UserProfile
from location.models import Location


class LocationApiTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9900000011",
            email="seeker@location.test",
            name="Location Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9900000012",
            email="caretaker@location.test",
            name="Location Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.careseeker)
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)

    def test_set_location_for_careseeker(self):
        response = self.seeker_client.post(
            "/api/location/set/",
            {
                "latitude": 27.7172,
                "longitude": 85.3240,
                "address": "Kathmandu",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        location = Location.objects.get(user=self.careseeker)
        self.assertEqual(location.address, "Kathmandu")

    @patch("location.views.reverse_geocode")
    def test_location_auto_resolves_and_links_caretaker_profile(self, mock_reverse):
        mock_reverse.return_value = {"address": "Lalitpur, Nepal"}
        response = self.caretaker_client.post(
            "/api/location/set/",
            {"latitude": 27.6644, "longitude": 85.3188},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        location = Location.objects.get(user=self.caretaker)
        self.assertEqual(location.address, "Lalitpur, Nepal")
        profile = UserProfile.objects.get(user=self.caretaker)
        self.assertEqual(profile.location_id, location.id)

    @patch("location.views.reverse_geocode")
    def test_resolve_location_validation(self, mock_reverse):
        invalid = self.seeker_client.get(
            "/api/location/resolve/?latitude=abc&longitude=85.3"
        )
        self.assertEqual(invalid.status_code, 400)

        mock_reverse.return_value = {"address": "Bhaktapur, Nepal"}
        resolved = self.seeker_client.get(
            "/api/location/resolve/?latitude=27.67&longitude=85.43"
        )
        self.assertEqual(resolved.status_code, 200)
        self.assertEqual(resolved.data["address"], "Bhaktapur, Nepal")
