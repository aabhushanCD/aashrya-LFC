from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import AdminActionLog, User
from agreement.models import Agreement
from disputes.models import Dispute
from notifications.models import Notification


class MarketplaceFlowTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9800000001",
            email="seeker@test.local",
            name="Test Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9800000002",
            email="caretaker@test.local",
            name="Test Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.admin = User.objects.create_superuser(
            phone="9800000003",
            email="admin@test.local",
            name="Test Admin",
            password="TestPass123!",
        )

    def client_for(self, phone):
        client = APIClient()
        response = client.post(
            "/api/auth/login/",
            {"phone": phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        return client

    def test_registration_rejects_admin_role(self):
        client = APIClient()
        response = client.post(
            "/api/auth/register/",
            {
                "phone": "9800000099",
                "email": "badadmin@test.local",
                "name": "Bad Admin",
                "password": "Password@123",
                "role": "admin",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(phone="9800000099").exists())

    def test_marketplace_lifecycle_and_dispute_resolution(self):
        seeker = self.client_for(self.careseeker.phone)
        caretaker = self.client_for(self.caretaker.phone)
        admin = self.client_for(self.admin.phone)

        vacancy_response = seeker.post(
            "/api/vacancy/vacancies/",
            {
                "title": "Elderly caregiver",
                "description": "Support daily routines and appointments.",
                "requirements": ["First aid"],
                "location": "Kathmandu",
                "salary": 25000,
            },
            format="json",
        )
        self.assertEqual(vacancy_response.status_code, 201)
        vacancy_id = vacancy_response.data["id"]

        apply_response = caretaker.post(
            "/api/application/apply/",
            {"vacancy": vacancy_id, "message": "I have experience."},
            format="json",
        )
        self.assertEqual(apply_response.status_code, 201)
        application_id = apply_response.data["id"]

        accept_response = seeker.post(
            f"/api/application/{application_id}/accept/",
            {
                "agreed_price": 26000,
                "start_date": "2026-12-20",
                "end_date": "2027-03-20",
                "work_schedule": "Mon-Fri 9am-3pm",
                "tasks": "Daily care support.",
                "special_terms": "Sundays off.",
            },
            format="json",
        )
        self.assertEqual(accept_response.status_code, 200)
        agreement_id = accept_response.data["agreement_id"]
        agreement = Agreement.objects.get(agreement_id=agreement_id)
        self.assertEqual(agreement.agreement_status, "pending")
        self.assertIn("Sundays off.", agreement.final_text)

        pending_dispute = caretaker.post(
            "/api/disputes/",
            {
                "agreement_id": agreement_id,
                "category": "schedule",
                "priority": "medium",
                "issue_description": "Cannot dispute before accepting the agreement.",
            },
            format="json",
        )
        self.assertEqual(pending_dispute.status_code, 400)

        accept_agreement = caretaker.post(f"/api/agreement/{agreement_id}/accept/")
        self.assertEqual(accept_agreement.status_code, 200)
        self.assertEqual(accept_agreement.data["agreement"]["agreement_status"], "active")

        request_completion = caretaker.post(f"/api/agreement/{agreement_id}/request-completion/")
        self.assertEqual(request_completion.status_code, 200)

        confirm_completion = seeker.post(f"/api/agreement/{agreement_id}/confirm-completion/")
        self.assertEqual(confirm_completion.status_code, 200)
        self.assertEqual(confirm_completion.data["agreement"]["agreement_status"], "completed")

        dispute_response = caretaker.post(
            "/api/disputes/",
            {
                "agreement_id": agreement_id,
                "category": "payment",
                "priority": "high",
                "issue_description": "The final payment amount does not match the agreement.",
            },
            format="json",
        )
        self.assertEqual(dispute_response.status_code, 201)
        dispute_id = dispute_response.data["dispute_id"]
        self.assertTrue(Notification.objects.filter(user=self.admin).exists())

        non_participant = self.client_for(self.careseeker.phone)
        admin_only = non_participant.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "under_review"},
            format="json",
        )
        self.assertEqual(admin_only.status_code, 403)

        review_response = admin.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "under_review"},
            format="json",
        )
        self.assertEqual(review_response.status_code, 200)

        resolve_response = admin.patch(
            f"/api/disputes/{dispute_id}/admin/",
            {"status": "resolved", "resolution": "Both parties agreed on the corrected amount."},
            format="json",
        )
        self.assertEqual(resolve_response.status_code, 200)
        self.assertEqual(Dispute.objects.get(pk=dispute_id).status, "resolved")
        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="dispute_resolve",
                target_entity=str(dispute_id),
            ).exists()
        )

    def test_health_endpoint(self):
        response = self.client.get("/healthz/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
