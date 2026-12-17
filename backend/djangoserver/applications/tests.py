from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from agreement.models import Agreement
from applications.models import Application
from vacancy.models import Vacancy


class ApplicationApiTests(TestCase):
    def setUp(self):
        self.seeker = User.objects.create_user(
            phone="9900000031",
            email="seeker@applications.test",
            name="Application Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.other_seeker = User.objects.create_user(
            phone="9900000032",
            email="other@applications.test",
            name="Other Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9900000033",
            email="caretaker@applications.test",
            name="Application Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.other_caretaker = User.objects.create_user(
            phone="9900000034",
            email="othercaretaker@applications.test",
            name="Other Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.vacancy = Vacancy.objects.create(
            title="Care role",
            description="Support role.",
            location="Kathmandu",
            salary=16000,
            posted_by=self.seeker,
        )
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.seeker)
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)
        self.other_caretaker_client = APIClient()
        self.other_caretaker_client.force_authenticate(user=self.other_caretaker)

    def apply(self, client, message="I can help."):
        return client.post(
            "/api/application/apply/",
            {"vacancy": self.vacancy.id, "message": message},
            format="json",
        )

    def test_apply_role_and_duplicate_rules(self):
        created = self.apply(self.caretaker_client)
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["status"], "pending")

        duplicate = self.apply(self.caretaker_client)
        self.assertEqual(duplicate.status_code, 400)

        seeker_attempt = self.apply(self.seeker_client)
        self.assertEqual(seeker_attempt.status_code, 403)

        mine = self.caretaker_client.get("/api/application/my-applications/")
        self.assertEqual(mine.status_code, 200)
        self.assertEqual(len(mine.data), 1)

        owner_view = self.seeker_client.get("/api/application/vacancy-applications/")
        self.assertEqual(owner_view.status_code, 200)
        self.assertEqual(len(owner_view.data), 1)

        other_view = self.other_caretaker_client.get("/api/application/vacancy-applications/")
        self.assertEqual(other_view.status_code, 200)
        self.assertEqual(other_view.data, [])

    def test_accept_reject_and_agreement_creation(self):
        application = Application.objects.create(
            vacancy=self.vacancy,
            caretaker=self.caretaker,
            message="Please consider me.",
        )
        not_owner = APIClient()
        not_owner.force_authenticate(user=self.other_seeker)
        self.assertEqual(
            not_owner.post(f"/api/application/{application.id}/accept/").status_code,
            403,
        )
        self.assertEqual(
            self.caretaker_client.post(f"/api/application/{application.id}/accept/").status_code,
            403,
        )

        bad_payload = self.seeker_client.post(
            f"/api/application/{application.id}/accept/",
            {"agreed_price": 17000, "start_date": "2027-02-01", "end_date": "2027-01-01"},
            format="json",
        )
        self.assertEqual(bad_payload.status_code, 400)

        accepted = self.seeker_client.post(
            f"/api/application/{application.id}/accept/",
            {
                "agreed_price": 17000,
                "start_date": "2027-01-01",
                "end_date": "2027-02-01",
                "work_schedule": "Mon-Fri 9-4",
                "tasks": "Daily care.",
            },
            format="json",
        )
        self.assertEqual(accepted.status_code, 200, accepted.data)
        agreement = Agreement.objects.get(agreement_id=accepted.data["agreement_id"])
        self.assertEqual(agreement.agreement_status, "pending")
        application.refresh_from_db()
        self.assertEqual(application.status, "accepted")

        second = Application.objects.create(
            vacancy=self.vacancy,
            caretaker=self.other_caretaker,
            message="Second applicant.",
        )
        rejected = self.seeker_client.post(f"/api/application/{second.id}/reject/")
        self.assertEqual(rejected.status_code, 200)
        second.refresh_from_db()
        self.assertEqual(second.status, "rejected")

    def test_delete_own_application_only(self):
        application = Application.objects.create(
            vacancy=self.vacancy,
            caretaker=self.caretaker,
            message="Delete me.",
        )
        other_delete = self.other_caretaker_client.delete(
            f"/api/application/{application.id}/delete/"
        )
        self.assertEqual(other_delete.status_code, 404)

        own_delete = self.caretaker_client.delete(
            f"/api/application/{application.id}/delete/"
        )
        self.assertEqual(own_delete.status_code, 204)
        self.assertFalse(Application.objects.filter(id=application.id).exists())
