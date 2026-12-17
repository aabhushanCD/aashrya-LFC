from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from vacancy.models import Vacancy


class VacancyApiTests(TestCase):
    def setUp(self):
        self.seeker = User.objects.create_user(
            phone="9900000021",
            email="seeker@vacancy.test",
            name="Vacancy Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.other_seeker = User.objects.create_user(
            phone="9900000022",
            email="other@vacancy.test",
            name="Other Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9900000023",
            email="caretaker@vacancy.test",
            name="Vacancy Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.vacancy = Vacancy.objects.create(
            title="Existing care role",
            description="Support role.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.seeker,
        )
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.seeker)
        self.other_client = APIClient()
        self.other_client.force_authenticate(user=self.other_seeker)
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)

    def test_create_and_role_scoped_listing(self):
        created = self.seeker_client.post(
            "/api/vacancy/vacancies/",
            {
                "title": "New role",
                "description": "New description",
                "requirements": ["First aid"],
                "location": "Pokhara",
                "salary": 18000,
                "work_type": "part-time",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["posted_by"], self.seeker.id)

        other_list = self.other_client.get("/api/vacancy/vacancies/")
        self.assertEqual(other_list.status_code, 200)
        self.assertEqual(other_list.data, [])

        caretaker_list = self.caretaker_client.get("/api/vacancy/vacancies/")
        self.assertEqual(caretaker_list.status_code, 200)
        self.assertGreaterEqual(len(caretaker_list.data), 2)

        forbidden_create = self.caretaker_client.post(
            "/api/vacancy/vacancies/",
            {
                "title": "Not allowed",
                "description": "No",
                "requirements": [],
                "location": "Kathmandu",
                "salary": 1000,
            },
            format="json",
        )
        self.assertEqual(forbidden_create.status_code, 403)

    def test_update_delete_ownership(self):
        other_patch = self.other_client.patch(
            f"/api/vacancy/vacancies/{self.vacancy.id}/",
            {"status": "closed"},
            format="json",
        )
        self.assertEqual(other_patch.status_code, 404)

        update = self.seeker_client.patch(
            f"/api/vacancy/vacancies/{self.vacancy.id}/",
            {"status": "closed"},
            format="json",
        )
        self.assertEqual(update.status_code, 200)
        self.assertEqual(update.data["status"], "closed")

        delete = self.seeker_client.delete(f"/api/vacancy/vacancies/{self.vacancy.id}/")
        self.assertEqual(delete.status_code, 204)
        self.assertFalse(Vacancy.objects.filter(id=self.vacancy.id).exists())
