from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import AdminActionLog, User
from agreement.models import Agreement
from disputes.models import Dispute
from notifications.models import Notification
from payments.models import EscrowTransaction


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

    @override_settings(
        PAYMENT_GATEWAYS={
            "sandbox": {
                "enabled": True,
                "base_url": "http://testserver",
            }
        }
    )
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
        self.assertEqual(
            accept_agreement.data["agreement"]["agreement_status"],
            "awaiting_payment",
        )
        escrow = EscrowTransaction.objects.get(agreement=agreement)
        self.assertEqual(escrow.escrow_status, "pending")

        blocked_completion = caretaker.post(
            f"/api/agreement/{agreement_id}/request-completion/"
        )
        self.assertEqual(blocked_completion.status_code, 400)

        initiated = seeker.post(
            "/api/payments/initiate/",
            {
                "agreement_id": agreement_id,
                "gateway": "sandbox",
                "method": "sandbox",
                "return_url": "http://testserver/payments/result",
            },
            format="json",
        )
        self.assertEqual(initiated.status_code, 201, initiated.data)
        payment_id = initiated.data["payment"]["payment_id"]
        verified = seeker.post(
            f"/api/payments/{payment_id}/verify/",
            {"sandbox_result": "success"},
            format="json",
        )
        self.assertEqual(verified.status_code, 200, verified.data)
        self.assertEqual(verified.data["status"], "completed")
        agreement.refresh_from_db()
        self.assertEqual(agreement.agreement_status, "active")
        escrow.refresh_from_db()
        self.assertEqual(escrow.escrow_status, "held")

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
        escrow.refresh_from_db()
        self.assertEqual(escrow.escrow_status, "disputed")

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
        escrow.refresh_from_db()
        self.assertEqual(escrow.escrow_status, "held")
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


class AuthFlowTests(TestCase):
    def setUp(self):
        from django.conf import settings

        self.settings = settings
        self.user = User.objects.create_user(
            phone="9866666601",
            email="auth@test.local",
            name="Auth User",
            password="TestPass123!",
            role="careseeker",
        )

    def login_client(self):
        client = APIClient()
        response = client.post(
            "/api/auth/login/",
            {"phone": self.user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        return client, response

    def refresh_cookie_name(self):
        return self.settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"]

    def test_weak_password_rejected_on_registration(self):
        client = APIClient()
        response = client.post(
            "/api/auth/register/",
            {
                "phone": "9866666699",
                "email": "weak@test.local",
                "name": "Weak Password",
                "password": "123",
                "role": "careseeker",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(phone="9866666699").exists())

    def test_refresh_rotates_tokens_and_blacklists_old_token(self):
        client, login_response = self.login_client()
        old_refresh = login_response.cookies[self.refresh_cookie_name()].value

        refreshed = client.post("/api/auth/refresh/")
        self.assertEqual(refreshed.status_code, 200)
        new_refresh = refreshed.cookies[self.refresh_cookie_name()].value
        self.assertNotEqual(old_refresh, new_refresh)

        old_client = APIClient()
        old_client.cookies[self.refresh_cookie_name()] = old_refresh
        reuse = old_client.post("/api/auth/refresh/")
        self.assertEqual(reuse.status_code, 401)

    def test_refresh_requires_cookie(self):
        response = APIClient().post("/api/auth/refresh/")
        self.assertEqual(response.status_code, 401)

    def test_logout_blacklists_refresh_token(self):
        client, login_response = self.login_client()
        refresh_token = login_response.cookies[self.refresh_cookie_name()].value

        logout = client.post("/api/auth/logout/")
        self.assertEqual(logout.status_code, 200)

        old_client = APIClient()
        old_client.cookies[self.refresh_cookie_name()] = refresh_token
        reuse = old_client.post("/api/auth/refresh/")
        self.assertEqual(reuse.status_code, 401)
