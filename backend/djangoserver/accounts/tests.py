from unittest.mock import MagicMock, patch

from django.conf import settings
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.emails import EmailDeliveryError, send_email
from accounts.models import AdminActionLog, User
from accounts.tokens import make_email_verification_token
from agreement.models import Agreement
from disputes.models import Dispute
from notifications.models import Notification
from payments.models import EscrowTransaction


class MarketplaceFlowTests(TestCase):
    def setUp(self):
        cache.clear()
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
        cache.clear()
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

def email_mock_response(status_code=200, payload=None):
    payload = payload if payload is not None else {"id": "email_test_1"}
    response = MagicMock()
    response.status_code = status_code
    response.json.return_value = payload
    response.text = str(payload)
    return response


def extract_link_query(text, path):
    import re
    from urllib.parse import parse_qs

    match = re.search(rf"http://frontend\.test{re.escape(path)}\?(\S+)", text)
    assert match, f"Link to {path} not found in email text: {text}"
    return {key: values[0] for key, values in parse_qs(match.group(1)).items()}


@override_settings(
    RESEND_API_KEY="test_resend_key",
    EMAIL_FROM="Aashrya <test@example.com>",
    FRONTEND_URL="http://frontend.test",
    EMAIL_VERIFICATION_MAX_AGE=259200,
    PASSWORD_RESET_TIMEOUT=3600,
)
class EmailPasswordAuthTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def tearDown(self):
        cache.clear()

    def test_register_requires_email_verification_then_login(self):
        with patch("accounts.emails.requests.post", return_value=email_mock_response()) as mock_post:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "phone": "9899000011",
                    "email": "newuser@test.local",
                    "name": "New User",
                    "password": "StrongPass123!",
                    "role": "careseeker",
                },
                format="json",
            )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotIn(settings.SIMPLE_JWT["AUTH_COOKIE"], response.cookies)
        mock_post.assert_called_once()
        email_payload = mock_post.call_args.kwargs["json"]
        self.assertEqual(email_payload["to"], ["newuser@test.local"])
        self.assertEqual(email_payload["from"], "Aashrya <test@example.com>")
        self.assertIn("http://frontend.test/verify-email?token=", email_payload["text"])

        user = User.objects.get(phone="9899000011")
        self.assertFalse(user.email_verified)
        self.assertEqual(user.status, "pending")

        blocked = self.client.post(
            "/api/auth/login/",
            {"phone": "9899000011", "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(blocked.status_code, 403)
        self.assertEqual(blocked.data["code"], "email_not_verified")
        self.assertEqual(blocked.data["email"], "newuser@test.local")

        params = extract_link_query(email_payload["text"], "/verify-email")
        verified = self.client.post(
            "/api/auth/verify-email/",
            {"token": params["token"]},
            format="json",
        )
        self.assertEqual(verified.status_code, 200, verified.data)
        user.refresh_from_db()
        self.assertTrue(user.email_verified)
        self.assertIsNotNone(user.email_verified_at)
        self.assertEqual(user.status, "active")

        login = self.client.post(
            "/api/auth/login/",
            {"phone": "9899000011", "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200, login.data)
        self.assertTrue(login.data["user"]["email_verified"])
        self.assertIn(settings.SIMPLE_JWT["AUTH_COOKIE"], login.cookies)

    def test_programmatic_users_default_to_verified(self):
        user = User.objects.create_user(
            phone="9899000012",
            email="programmatic@test.local",
            name="Programmatic User",
            password="StrongPass123!",
            role="careseeker",
        )
        self.assertTrue(user.email_verified)
        self.assertIsNotNone(user.email_verified_at)

    def test_verification_token_invalid_expired_and_idempotent(self):
        user = User.objects.create_user(
            phone="9899000013",
            email="verify@test.local",
            name="Verify User",
            password="StrongPass123!",
            role="careseeker",
            email_verified=False,
            email_verified_at=None,
        )
        bad = self.client.post(
            "/api/auth/verify-email/",
            {"token": "not-a-valid-token"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)

        token = make_email_verification_token(user)
        with override_settings(EMAIL_VERIFICATION_MAX_AGE=-1):
            expired = self.client.post(
                "/api/auth/verify-email/",
                {"token": token},
                format="json",
            )
        self.assertEqual(expired.status_code, 400)
        self.assertIn("expired", expired.data["error"].lower())

        verified = self.client.post(
            "/api/auth/verify-email/",
            {"token": token},
            format="json",
        )
        self.assertEqual(verified.status_code, 200)
        again = self.client.post(
            "/api/auth/verify-email/",
            {"token": token},
            format="json",
        )
        self.assertEqual(again.status_code, 200)

    def test_resend_verification_generic_response(self):
        unverified = User.objects.create_user(
            phone="9899000014",
            email="unverified@test.local",
            name="Unverified User",
            password="StrongPass123!",
            role="careseeker",
            email_verified=False,
            email_verified_at=None,
        )
        User.objects.create_user(
            phone="9899000015",
            email="verified@test.local",
            name="Verified User",
            password="StrongPass123!",
            role="careseeker",
        )

        with patch("accounts.emails.requests.post", return_value=email_mock_response()) as mock_post:
            unknown = self.client.post(
                "/api/auth/resend-verification/",
                {"email": "missing@test.local"},
                format="json",
            )
            verified = self.client.post(
                "/api/auth/resend-verification/",
                {"email": "verified@test.local"},
                format="json",
            )
            self.assertEqual(mock_post.call_count, 0)
            resent = self.client.post(
                "/api/auth/resend-verification/",
                {"email": unverified.email},
                format="json",
            )
            self.assertEqual(mock_post.call_count, 1)

        self.assertEqual(unknown.status_code, 200)
        self.assertEqual(verified.status_code, 200)
        self.assertEqual(resent.status_code, 200)
        self.assertEqual(unknown.data["message"], resent.data["message"])

    def test_password_reset_and_session_revocation(self):
        user = User.objects.create_user(
            phone="9899000016",
            email="reset@test.local",
            name="Reset User",
            password="TestPass123!",
            role="careseeker",
        )
        login = self.client.post(
            "/api/auth/login/",
            {"phone": user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        old_access = login.cookies[settings.SIMPLE_JWT["AUTH_COOKIE"]].value
        old_refresh = login.cookies[settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"]].value

        with patch("accounts.emails.requests.post", return_value=email_mock_response()) as mock_post:
            requested = self.client.post(
                "/api/auth/password-reset/",
                {"email": user.email},
                format="json",
            )
            self.assertEqual(requested.status_code, 200)
            self.assertEqual(mock_post.call_count, 1)
            unknown = self.client.post(
                "/api/auth/password-reset/",
                {"email": "missing@test.local"},
                format="json",
            )
            self.assertEqual(unknown.status_code, 200)
            self.assertEqual(mock_post.call_count, 1)
            reset_payload = mock_post.call_args.kwargs["json"]
            params = extract_link_query(reset_payload["text"], "/reset-password")

        weak = self.client.post(
            "/api/auth/password-reset/confirm/",
            {"uid": params["uid"], "token": params["token"], "new_password": "123"},
            format="json",
        )
        self.assertEqual(weak.status_code, 400)
        self.assertIn("password", weak.data)

        bad_token = self.client.post(
            "/api/auth/password-reset/confirm/",
            {"uid": params["uid"], "token": "bad-token", "new_password": "NewStrongPass123!"},
            format="json",
        )
        self.assertEqual(bad_token.status_code, 400)

        confirmed = self.client.post(
            "/api/auth/password-reset/confirm/",
            {
                "uid": params["uid"],
                "token": params["token"],
                "new_password": "NewStrongPass123!",
            },
            format="json",
        )
        self.assertEqual(confirmed.status_code, 200, confirmed.data)
        user.refresh_from_db()
        self.assertTrue(user.check_password("NewStrongPass123!"))
        self.assertEqual(user.password_version, 1)
        self.assertIsNotNone(user.password_changed_at)

        old_access_client = APIClient()
        old_access_client.cookies[settings.SIMPLE_JWT["AUTH_COOKIE"]] = old_access
        old_access_client.cookies[settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"]] = old_refresh
        me = old_access_client.get("/api/auth/authme/")
        self.assertEqual(me.status_code, 401)

        old_refresh_client = APIClient()
        old_refresh_client.cookies[settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"]] = old_refresh
        refreshed = old_refresh_client.post("/api/auth/refresh/")
        self.assertEqual(refreshed.status_code, 401)

        reuse = self.client.post(
            "/api/auth/password-reset/confirm/",
            {
                "uid": params["uid"],
                "token": params["token"],
                "new_password": "AnotherStrong123!",
            },
            format="json",
        )
        self.assertEqual(reuse.status_code, 400)

        old_login = APIClient().post(
            "/api/auth/login/",
            {"phone": user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(old_login.status_code, 401)
        new_login = APIClient().post(
            "/api/auth/login/",
            {"phone": user.phone, "password": "NewStrongPass123!"},
            format="json",
        )
        self.assertEqual(new_login.status_code, 200)

    def test_change_password_revokes_sessions(self):
        user = User.objects.create_user(
            phone="9899000017",
            email="change@test.local",
            name="Change User",
            password="TestPass123!",
            role="careseeker",
        )
        login = self.client.post(
            "/api/auth/login/",
            {"phone": user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        old_access = login.cookies[settings.SIMPLE_JWT["AUTH_COOKIE"]].value

        wrong = self.client.post(
            "/api/auth/change-password/",
            {"current_password": "WrongPass123!", "new_password": "NewStrongPass123!"},
            format="json",
        )
        self.assertEqual(wrong.status_code, 400)
        self.assertIn("Current password", wrong.data["error"])

        weak = self.client.post(
            "/api/auth/change-password/",
            {"current_password": "TestPass123!", "new_password": "123"},
            format="json",
        )
        self.assertEqual(weak.status_code, 400)

        changed = self.client.post(
            "/api/auth/change-password/",
            {"current_password": "TestPass123!", "new_password": "NewStrongPass123!"},
            format="json",
        )
        self.assertEqual(changed.status_code, 200, changed.data)
        user.refresh_from_db()
        self.assertTrue(user.check_password("NewStrongPass123!"))
        self.assertEqual(user.password_version, 1)

        old_access_client = APIClient()
        old_access_client.cookies[settings.SIMPLE_JWT["AUTH_COOKIE"]] = old_access
        self.assertEqual(old_access_client.get("/api/auth/authme/").status_code, 401)

        new_login = APIClient().post(
            "/api/auth/login/",
            {"phone": user.phone, "password": "NewStrongPass123!"},
            format="json",
        )
        self.assertEqual(new_login.status_code, 200)

    @override_settings(RESEND_API_KEY="")
    def test_email_service_debug_fallback_and_errors(self):
        with self.settings(DEBUG=True):
            with self.assertLogs("accounts.emails", level="WARNING") as logs:
                result = send_email(
                    to="user@test.local",
                    subject="Test",
                    html="<p>Test</p>",
                    text="Test text",
                )
            self.assertIsNone(result)
            self.assertIn("user@test.local", logs.output[0])

        with self.settings(DEBUG=False):
            with self.assertRaises(EmailDeliveryError):
                send_email(to="user@test.local", subject="Test", html="", text="")

        with self.settings(DEBUG=False, RESEND_API_KEY="test_key"):
            with patch(
                "accounts.emails.requests.post",
                return_value=email_mock_response(400, {"message": "Invalid API key"}),
            ):
                with self.assertRaises(EmailDeliveryError):
                    send_email(to="user@test.local", subject="Test", html="", text="")

        with self.settings(DEBUG=True, RESEND_API_KEY="test_key"):
            with patch(
                "accounts.emails.requests.post",
                return_value=email_mock_response(
                    403,
                    {"message": "The domain is not verified."},
                ),
            ):
                with self.assertLogs("accounts.emails", level="WARNING") as logs:
                    result = send_email(
                        to="user@test.local",
                        subject="Verify",
                        html="",
                        text="Verification link: http://frontend.test/verify-email?token=abc",
                    )
            self.assertIsNone(result)
            self.assertIn("http://frontend.test/verify-email?token=abc", logs.output[0])


@override_settings(
    LOGIN_MAX_FAILED_ATTEMPTS=3,
    LOGIN_FAILURE_WINDOW_SECONDS=600,
    LOGIN_LOCKOUT_SECONDS=300,
)
class LoginProtectionTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            phone="9899000021",
            email="lockout@test.local",
            name="Lockout User",
            password="TestPass123!",
            role="careseeker",
        )
        self.client = APIClient()

    def tearDown(self):
        cache.clear()

    def test_lockout_after_repeated_failures(self):
        for _ in range(2):
            resp = self.client.post(
                "/api/auth/login/",
                {"phone": self.user.phone, "password": "WrongPassword1!"},
                format="json",
            )
            self.assertEqual(resp.status_code, 401)

        third = self.client.post(
            "/api/auth/login/",
            {"phone": self.user.phone, "password": "WrongPassword1!"},
            format="json",
        )
        self.assertEqual(third.status_code, 429)
        self.assertGreater(third.data["retry_after"], 0)
        self.assertIn("Retry-After", third.headers)

        blocked_correct = self.client.post(
            "/api/auth/login/",
            {"phone": self.user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(blocked_correct.status_code, 429)

        cache.clear()
        success = self.client.post(
            "/api/auth/login/",
            {"phone": self.user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(success.status_code, 200)

    def test_successful_login_clears_failure_count(self):
        for _ in range(2):
            resp = self.client.post(
                "/api/auth/login/",
                {"phone": self.user.phone, "password": "WrongPassword1!"},
                format="json",
            )
            self.assertEqual(resp.status_code, 401)
        ok = self.client.post(
            "/api/auth/login/",
            {"phone": self.user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(ok.status_code, 200)

        for _ in range(2):
            resp = self.client.post(
                "/api/auth/login/",
                {"phone": self.user.phone, "password": "WrongPassword1!"},
                format="json",
            )
            self.assertEqual(resp.status_code, 401)
        ok_again = self.client.post(
            "/api/auth/login/",
            {"phone": self.user.phone, "password": "TestPass123!"},
            format="json",
        )
        self.assertEqual(ok_again.status_code, 200)

    def test_login_throttle_returns_429(self):
        rates = {
            **settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"],
            "anon": "1000/min",
            "login": "2/min",
        }
        with override_settings(
            REST_FRAMEWORK={
                **settings.REST_FRAMEWORK,
                "DEFAULT_THROTTLE_RATES": rates,
            },
            LOGIN_MAX_FAILED_ATTEMPTS=10,
        ):
            for _ in range(2):
                resp = self.client.post(
                    "/api/auth/login/",
                    {"phone": self.user.phone, "password": "WrongPassword1!"},
                    format="json",
                )
                self.assertEqual(resp.status_code, 401)
            throttled = self.client.post(
                "/api/auth/login/",
                {"phone": self.user.phone, "password": "WrongPassword1!"},
                format="json",
            )
            self.assertEqual(throttled.status_code, 429)
            self.assertIn("detail", throttled.data)

class ApiSchemaTests(TestCase):
    def test_schema_and_documentation_endpoints(self):
        cache.clear()
        client = APIClient()
        schema = client.get("/api/schema/")
        self.assertEqual(schema.status_code, 200)
        content = schema.content.decode("utf-8")
        self.assertIn("openapi:", content)
        self.assertIn("/api/auth/login/", content)
        self.assertIn("/api/payments/initiate/", content)
        self.assertIn("cookieAuth", content)

        swagger = client.get("/api/schema/swagger-ui/")
        self.assertEqual(swagger.status_code, 200)
        self.assertIn(b"swagger", swagger.content.lower())

        redoc = client.get("/api/schema/redoc/")
        self.assertEqual(redoc.status_code, 200)
        self.assertIn(b"redoc", redoc.content.lower())
