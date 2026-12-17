import base64
import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from agreement.models import Agreement
from caretakers.models import UserProfile
from notifications.models import Notification
from payments.gateways.base import (
    InitiationResult,
    PaymentGateway,
    PaymentMethodOption,
    RefundResult,
    VerificationResult,
)
from payments.gateways.esewa import EsewaGateway
from payments.gateways.khalti import KhaltiGateway
from payments.gateways.sandbox import SandboxGateway
from payments.gateways.stripe import StripeGateway
from payments.models import EscrowTransaction, Payment, PayoutRequest
from vacancy.models import Vacancy


def mock_response(status_code=200, payload=None):
    payload = payload if payload is not None else {}
    response = MagicMock()
    response.status_code = status_code
    response.json.return_value = payload
    response.text = json.dumps(payload)
    return response


class FakeGateway(PaymentGateway):
    code = "fake"
    name = "Fake Pay"
    methods = (PaymentMethodOption("wallet", "Fake Wallet"),)

    def initiate(self, *, payment, escrow, agreement, return_url, cancel_url=""):
        return InitiationResult(
            provider_payment_id="fake_pid",
            redirect_url=f"https://fake.pay/checkout/{payment.payment_id}",
            payload={"session": "fake_session"},
        )

    def verify(self, *, payment, data):
        if data.get("fail"):
            return VerificationResult(
                success=False,
                status="failed",
                failure_reason="Declined by fake gateway.",
                payload={"result": "failed"},
            )
        if data.get("pending"):
            return VerificationResult(
                success=False,
                status="pending",
                payload={"result": "pending"},
            )
        return VerificationResult(
            success=True,
            status="completed",
            provider_payment_id="fake_pid",
            provider_reference="fake_ref",
            payload={"result": "paid"},
        )

    def refund(self, *, payment, amount=None, reason=""):
        return RefundResult(
            success=True,
            provider_reference="fake_refund",
            payload={"refunded": True, "reason": reason},
        )


class PaymentGatewayAdapterTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9877777701",
            email="seeker@payadapter.test",
            name="Pay Adapter Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9877777702",
            email="caretaker@payadapter.test",
            name="Pay Adapter Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.vacancy = Vacancy.objects.create(
            title="Adapter test role",
            description="Role for payment adapter tests.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=Decimal("15000.00"),
            agreement_status="active",
        )
        self.escrow = EscrowTransaction.objects.create(
            agreement=self.agreement,
            total_amount=Decimal("15000.00"),
            platform_fee=Decimal("0.00"),
        )
        self.payment = Payment.objects.create(
            escrow=self.escrow,
            gateway="khalti",
            payment_method="khalti_wallet",
            amount=Decimal("15000.00"),
            status="pending",
        )

    def test_khalti_initiate_and_verify(self):
        gateway = KhaltiGateway(
            {"secret_key": "khalti_secret", "base_url": "https://khalti.test/api/v2"}
        )
        with patch(
            "payments.gateways.khalti.requests.post",
            return_value=mock_response(
                200,
                {"pid": "pid_123", "payment_url": "https://khalti.test/pay/pid_123"},
            ),
        ) as mock_post:
            result = gateway.initiate(
                payment=self.payment,
                escrow=self.escrow,
                agreement=self.agreement,
                return_url="http://front/payments/result/pid",
            )
            sent = mock_post.call_args.kwargs["json"]
            self.assertEqual(sent["amount"], 1500000)
            self.assertEqual(sent["purchase_order_id"], str(self.payment.payment_id))
            self.assertEqual(result.provider_payment_id, "pid_123")
            self.assertEqual(result.redirect_url, "https://khalti.test/pay/pid_123")

        self.payment.provider_payment_id = "pid_123"
        with patch(
            "payments.gateways.khalti.requests.post",
            return_value=mock_response(
                200,
                {
                    "status": "Completed",
                    "total_amount": 1500000,
                    "transaction_id": "kh_tx_1",
                },
            ),
        ):
            verified = gateway.verify(payment=self.payment, data={"pidx": "pid_123"})
        self.assertTrue(verified.success)
        self.assertEqual(verified.status, "completed")
        self.assertEqual(verified.provider_reference, "kh_tx_1")

        with patch(
            "payments.gateways.khalti.requests.post",
            return_value=mock_response(
                200,
                {"status": "Completed", "total_amount": 100},
            ),
        ):
            mismatch = gateway.verify(payment=self.payment, data={"pidx": "pid_123"})
        self.assertFalse(mismatch.success)
        self.assertEqual(mismatch.status, "failed")

    def test_esewa_initiate_and_verify(self):
        config = {
            "product_code": "EPAYTEST",
            "secret_key": "esewa_secret",
            "form_url": "https://esewa.test/form",
            "status_url": "https://esewa.test/status",
        }
        gateway = EsewaGateway(config)
        result = gateway.initiate(
            payment=self.payment,
            escrow=self.escrow,
            agreement=self.agreement,
            return_url="http://front/payments/result/pid",
        )
        self.assertEqual(result.form_url, "https://esewa.test/form")
        fields = result.form_fields
        self.assertEqual(fields["transaction_uuid"], str(self.payment.payment_id))
        self.assertEqual(fields["total_amount"], "15000.00")
        message = (
            f"total_amount={fields['total_amount']},"
            f"transaction_uuid={fields['transaction_uuid']},"
            f"product_code={fields['product_code']}"
        )
        expected_signature = base64.b64encode(
            hmac.new(b"esewa_secret", message.encode(), hashlib.sha256).digest()
        ).decode()
        self.assertEqual(fields["signature"], expected_signature)

        callback_fields = {
            "transaction_code": "esewa_tx_1",
            "status": "COMPLETE",
            "total_amount": "15000.00",
            "transaction_uuid": str(self.payment.payment_id),
            "product_code": "EPAYTEST",
        }
        signed_fields = "status,total_amount,transaction_uuid,product_code"
        signed_message = ",".join(
            f"{field}={callback_fields[field]}" for field in signed_fields.split(",")
        )
        callback_signature = base64.b64encode(
            hmac.new(b"esewa_secret", signed_message.encode(), hashlib.sha256).digest()
        ).decode()
        callback_fields["signed_field_names"] = signed_fields
        callback_fields["signature"] = callback_signature
        encoded = base64.b64encode(json.dumps(callback_fields).encode()).decode()

        verified = gateway.verify(payment=self.payment, data={"data": encoded})
        self.assertTrue(verified.success)
        self.assertEqual(verified.provider_reference, "esewa_tx_1")

        tampered = {**callback_fields, "signature": "bad-signature"}
        tampered_encoded = base64.b64encode(json.dumps(tampered).encode()).decode()
        failed = gateway.verify(payment=self.payment, data={"data": tampered_encoded})
        self.assertFalse(failed.success)
        self.assertIn("signature", failed.failure_reason.lower())

        with patch(
            "payments.gateways.esewa.requests.get",
            return_value=mock_response(
                200,
                {
                    "status": "COMPLETE",
                    "total_amount": "15000.00",
                    "transaction_uuid": str(self.payment.payment_id),
                    "product_code": "EPAYTEST",
                    "transaction_code": "esewa_tx_2",
                },
            ),
        ) as mock_get:
            status_verified = gateway.verify(payment=self.payment, data={})
            self.assertEqual(
                mock_get.call_args.kwargs["params"]["transaction_uuid"],
                str(self.payment.payment_id),
            )
        self.assertTrue(status_verified.success)
        self.assertEqual(status_verified.provider_reference, "esewa_tx_2")

    def test_stripe_initiate_verify_and_refund(self):
        gateway = StripeGateway(
            {
                "secret_key": "sk_test_123",
                "currency": "usd",
                "api_base": "https://stripe.test/v1",
            }
        )
        with patch(
            "payments.gateways.stripe.requests.post",
            return_value=mock_response(
                200,
                {"id": "cs_test_1", "url": "https://checkout.stripe.test/cs_test_1"},
            ),
        ) as mock_post:
            result = gateway.initiate(
                payment=self.payment,
                escrow=self.escrow,
                agreement=self.agreement,
                return_url="http://front/payments/result/pid",
            )
            sent = mock_post.call_args.kwargs["data"]
            self.assertEqual(sent["line_items[0][price_data][unit_amount]"], 1500000)
            self.assertEqual(sent["line_items[0][price_data][currency]"], "usd")
            self.assertEqual(result.provider_payment_id, "cs_test_1")
            self.assertEqual(result.redirect_url, "https://checkout.stripe.test/cs_test_1")

        self.payment.provider_payment_id = "cs_test_1"
        with patch(
            "payments.gateways.stripe.requests.get",
            return_value=mock_response(
                200,
                {
                    "id": "cs_test_1",
                    "status": "complete",
                    "payment_status": "paid",
                    "amount_total": 1500000,
                    "payment_intent": "pi_test_1",
                },
            ),
        ):
            verified = gateway.verify(payment=self.payment, data={})
        self.assertTrue(verified.success)
        self.assertEqual(verified.provider_reference, "pi_test_1")

        self.payment.provider_reference = "pi_test_1"
        with patch(
            "payments.gateways.stripe.requests.post",
            return_value=mock_response(200, {"id": "re_test_1", "status": "succeeded"}),
        ) as mock_refund:
            refunded = gateway.refund(
                payment=self.payment,
                amount=Decimal("15000.00"),
                reason="Test refund",
            )
            sent = mock_refund.call_args.kwargs["data"]
            self.assertEqual(sent["payment_intent"], "pi_test_1")
            self.assertEqual(sent["amount"], 1500000)
        self.assertTrue(refunded.success)
        self.assertEqual(refunded.provider_reference, "re_test_1")

    def test_sandbox_gateway_flow(self):
        gateway = SandboxGateway({"base_url": "http://backend.test"})
        result = gateway.initiate(
            payment=self.payment,
            escrow=self.escrow,
            agreement=self.agreement,
            return_url="http://front/payments/result/pid",
            cancel_url="http://front/agreements/1",
        )
        self.assertEqual(
            result.redirect_url,
            f"http://backend.test/api/payments/sandbox/checkout/{self.payment.payment_id}/",
        )
        self.assertEqual(result.payload["return_url"], "http://front/payments/result/pid")
        self.assertEqual(result.payload["cancel_url"], "http://front/agreements/1")

        success = gateway.verify(payment=self.payment, data={"sandbox_result": "success"})
        self.assertTrue(success.success)
        self.assertEqual(success.status, "completed")
        self.assertEqual(
            success.provider_reference,
            f"sandbox_ref_{self.payment.payment_id}",
        )

        failure = gateway.verify(payment=self.payment, data={"sandbox_result": "failure"})
        self.assertFalse(failure.success)
        self.assertEqual(failure.status, "failed")

        pending = gateway.verify(payment=self.payment, data={})
        self.assertFalse(pending.success)
        self.assertEqual(pending.status, "pending")

        refunded = gateway.refund(payment=self.payment, reason="Test")
        self.assertTrue(refunded.success)
        self.assertEqual(refunded.status, "refunded")


@override_settings(
    PAYMENT_GATEWAYS={
        "khalti": {
            "enabled": True,
            "secret_key": "khalti_secret",
            "base_url": "https://khalti.test/api/v2/",
        },
        "esewa": {
            "enabled": True,
            "product_code": "EPAYTEST",
            "secret_key": "esewa_secret",
            "form_url": "https://esewa.test/form",
            "status_url": "https://esewa.test/status",
        },
        "stripe": {
            "enabled": True,
            "secret_key": "sk_test_123",
            "currency": "usd",
            "api_base": "https://stripe.test/v1",
        },
    }
)
class PaymentApiTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9877777711",
            email="seeker@payapi.test",
            name="Pay API Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9877777712",
            email="caretaker@payapi.test",
            name="Pay API Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.outsider = User.objects.create_user(
            phone="9877777713",
            email="outsider@payapi.test",
            name="Pay API Outsider",
            password="TestPass123!",
            role="careseeker",
        )
        self.admin = User.objects.create_superuser(
            phone="9877777714",
            email="admin@payapi.test",
            name="Pay API Admin",
            password="TestPass123!",
        )
        self.profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.vacancy = Vacancy.objects.create(
            title="Payment API role",
            description="Role for payment API tests.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=Decimal("15000.00"),
            agreement_status="awaiting_payment",
        )
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.careseeker)
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)
        self.outsider_client = APIClient()
        self.outsider_client.force_authenticate(user=self.outsider)
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)
        self.fake_gateway = FakeGateway({})

    def initiate_payload(self, **overrides):
        payload = {
            "agreement_id": str(self.agreement.agreement_id),
            "gateway": "fake",
            "method": "wallet",
            "return_url": "http://localhost:5173/payments/result",
            "cancel_url": "http://localhost:5173/agreements/test",
        }
        payload.update(overrides)
        return payload

    def test_sandbox_checkout_page(self):
        escrow = EscrowTransaction.objects.create(
            agreement=self.agreement,
            total_amount=Decimal("15000.00"),
            platform_fee=Decimal("0.00"),
        )
        payment = Payment.objects.create(
            escrow=escrow,
            gateway="sandbox",
            payment_method="sandbox",
            amount=Decimal("15000.00"),
            status="pending",
            gateway_payload={
                "return_url": f"http://localhost:5173/payments/result/{escrow.agreement_id}",
                "cancel_url": "http://localhost:5173/agreements/back",
            },
        )
        response = APIClient().get(f"/api/payments/sandbox/checkout/{payment.payment_id}/")
        self.assertEqual(response.status_code, 200)
        content = response.content.decode()
        self.assertIn("Simulate successful payment", content)
        self.assertIn("sandbox_result=success", content)
        self.assertIn("sandbox_result=failure", content)

    def test_gateway_listing(self):
        response = self.seeker_client.get("/api/payments/gateways/")
        self.assertEqual(response.status_code, 200)
        codes = {gateway["code"] for gateway in response.data}
        self.assertEqual(codes, {"khalti", "esewa", "stripe"})
        khalti = next(item for item in response.data if item["code"] == "khalti")
        self.assertTrue(khalti["configured"])
        self.assertEqual(
            {method["code"] for method in khalti["methods"]},
            {"khalti_wallet", "ebanking"},
        )

    @patch("payments.services.get_gateway")
    def test_full_payment_lifecycle(self, mock_get_gateway):
        mock_get_gateway.return_value = self.fake_gateway

        initiated = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        self.assertEqual(initiated.status_code, 201, initiated.data)
        payment_id = initiated.data["payment"]["payment_id"]
        self.assertEqual(initiated.data["payment"]["status"], "pending")
        self.assertEqual(
            initiated.data["redirect_url"],
            f"https://fake.pay/checkout/{payment_id}",
        )
        escrow = EscrowTransaction.objects.get(agreement=self.agreement)
        self.assertEqual(escrow.total_amount, Decimal("15000.00"))

        overview = self.caretaker_client.get(
            f"/api/payments/agreement/{self.agreement.agreement_id}/"
        )
        self.assertEqual(overview.status_code, 200)
        self.assertEqual(len(overview.data["payments"]), 1)
        self.assertEqual(overview.data["escrow"]["escrow_status"], "pending")

        forbidden_detail = self.outsider_client.get(f"/api/payments/{payment_id}/")
        self.assertEqual(forbidden_detail.status_code, 403)

        verified = self.seeker_client.post(
            f"/api/payments/{payment_id}/verify/",
            {"ok": "1"},
            format="json",
        )
        self.assertEqual(verified.status_code, 200, verified.data)
        self.assertEqual(verified.data["status"], "completed")
        self.assertIsNotNone(verified.data["paid_at"])
        self.assertEqual(verified.data["provider_reference"], "fake_ref")
        self.agreement.refresh_from_db()
        self.assertEqual(self.agreement.agreement_status, "active")
        escrow.refresh_from_db()
        self.assertEqual(escrow.escrow_status, "held")
        self.assertTrue(
            Notification.objects.filter(
                user=self.caretaker,
                message__contains="You can start work now",
            ).exists()
        )

        caretaker_release = self.caretaker_client.post(
            f"/api/payments/{payment_id}/release/"
        )
        self.assertEqual(caretaker_release.status_code, 403)

        early_release = self.seeker_client.post(
            f"/api/payments/{payment_id}/release/"
        )
        self.assertEqual(early_release.status_code, 400)

        self.agreement.agreement_status = "completed"
        self.agreement.save(update_fields=["agreement_status"])
        released = self.seeker_client.post(f"/api/payments/{payment_id}/release/")
        self.assertEqual(released.status_code, 200, released.data)
        self.assertEqual(released.data["escrow"]["escrow_status"], "released")
        self.assertIsNotNone(released.data["payment"]["release_date"])
        self.assertTrue(
            Notification.objects.filter(
                user=self.caretaker,
                message__contains="has been released",
            ).exists()
        )

    @patch("payments.services.get_gateway")
    def test_verify_failure_and_pending_states(self, mock_get_gateway):
        mock_get_gateway.return_value = self.fake_gateway
        initiated = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        payment_id = initiated.data["payment"]["payment_id"]

        pending = self.seeker_client.post(
            f"/api/payments/{payment_id}/verify/",
            {"pending": "1"},
            format="json",
        )
        self.assertEqual(pending.status_code, 200)
        self.assertEqual(pending.data["status"], "pending")

        failed = self.seeker_client.post(
            f"/api/payments/{payment_id}/verify/",
            {"fail": "1"},
            format="json",
        )
        self.assertEqual(failed.status_code, 200)
        self.assertEqual(failed.data["status"], "failed")
        self.assertIn("Declined", failed.data["failure_reason"])

        self.agreement.refresh_from_db()
        self.assertEqual(self.agreement.agreement_status, "awaiting_payment")
        escrow = EscrowTransaction.objects.get(agreement=self.agreement)
        self.assertEqual(escrow.escrow_status, "pending")

    @patch("payments.services.get_gateway")
    def test_refund_by_admin(self, mock_get_gateway):
        mock_get_gateway.return_value = self.fake_gateway
        initiated = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        payment_id = initiated.data["payment"]["payment_id"]
        self.seeker_client.post(
            f"/api/payments/{payment_id}/verify/",
            {"ok": "1"},
            format="json",
        )

        seeker_refund = self.seeker_client.post(
            f"/api/payments/{payment_id}/refund/",
            {"reason": "Not allowed"},
            format="json",
        )
        self.assertEqual(seeker_refund.status_code, 403)

        refunded = self.admin_client.post(
            f"/api/payments/{payment_id}/refund/",
            {"reason": "Agreement cancelled"},
            format="json",
        )
        self.assertEqual(refunded.status_code, 200, refunded.data)
        self.assertEqual(refunded.data["payment"]["status"], "refunded")
        self.assertEqual(refunded.data["escrow"]["escrow_status"], "refunded")
        from accounts.models import AdminActionLog

        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="payment_refund",
                target_entity=payment_id,
            ).exists()
        )

    @patch("payments.services.get_gateway")
    def test_initiate_guards(self, mock_get_gateway):
        mock_get_gateway.return_value = self.fake_gateway

        caretaker_attempt = self.caretaker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        self.assertEqual(caretaker_attempt.status_code, 403)

        outsider_attempt = self.outsider_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        self.assertEqual(outsider_attempt.status_code, 403)

        bad_method = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(method="card"),
            format="json",
        )
        self.assertEqual(bad_method.status_code, 400)

        missing_fields = self.seeker_client.post(
            "/api/payments/initiate/",
            {"agreement_id": str(self.agreement.agreement_id)},
            format="json",
        )
        self.assertEqual(missing_fields.status_code, 400)

        self.agreement.agreement_status = "pending"
        self.agreement.save(update_fields=["agreement_status"])
        not_active = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        self.assertEqual(not_active.status_code, 400)

        self.agreement.agreement_status = "active"
        self.agreement.save(update_fields=["agreement_status"])
        active_attempt = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        self.assertEqual(active_attempt.status_code, 400)
        self.assertEqual(
            self.outsider_client.get(
                f"/api/payments/agreement/{self.agreement.agreement_id}/"
            ).status_code,
            403,
        )

    @patch("payments.services.get_gateway")
    def test_admin_overview_and_admin_release(self, mock_get_gateway):
        mock_get_gateway.return_value = self.fake_gateway
        initiated = self.seeker_client.post(
            "/api/payments/initiate/",
            self.initiate_payload(),
            format="json",
        )
        payment_id = initiated.data["payment"]["payment_id"]
        self.seeker_client.post(
            f"/api/payments/{payment_id}/verify/",
            {"ok": "1"},
            format="json",
        )
        self.agreement.agreement_status = "terminated"
        self.agreement.save(update_fields=["agreement_status"])

        forbidden = self.seeker_client.get("/api/payments/admin/overview/")
        self.assertEqual(forbidden.status_code, 403)

        overview = self.admin_client.get("/api/payments/admin/overview/")
        self.assertEqual(overview.status_code, 200)
        self.assertEqual(overview.data["summary"]["escrow_totals"]["held"]["count"], 1)
        self.assertEqual(
            overview.data["summary"]["payment_status_counts"]["completed"],
            1,
        )
        self.assertEqual(len(overview.data["escrows"]), 1)
        row = overview.data["escrows"][0]
        self.assertEqual(row["agreement_id"], str(self.agreement.agreement_id))
        self.assertEqual(row["latest_payment"]["gateway"], "fake")

        filtered = self.admin_client.get(
            "/api/payments/admin/overview/?escrow_status=released"
        )
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(filtered.data["escrows"], [])

        searched = self.admin_client.get(
            "/api/payments/admin/overview/?search=Pay API Seeker"
        )
        self.assertEqual(len(searched.data["escrows"]), 1)

        released = self.admin_client.post(f"/api/payments/{payment_id}/release/")
        self.assertEqual(released.status_code, 200, released.data)
        self.assertEqual(released.data["escrow"]["escrow_status"], "released")
        from accounts.models import AdminActionLog

        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="payment_release",
                target_entity=payment_id,
            ).exists()
        )

class EscrowGatingTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9877777791",
            email="seeker@gating.test",
            name="Gating Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9877777792",
            email="caretaker@gating.test",
            name="Gating Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.vacancy = Vacancy.objects.create(
            title="Gating test role",
            description="Role for escrow gating tests.",
            location="Kathmandu",
            salary=18000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=Decimal("18000.00"),
            agreement_status="pending",
        )
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.careseeker)
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)

    def test_caretaker_accept_creates_pending_escrow_and_blocks_work(self):
        response = self.caretaker_client.post(
            f"/api/agreement/{self.agreement.agreement_id}/accept/"
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(
            response.data["agreement"]["agreement_status"],
            "awaiting_payment",
        )
        escrow = EscrowTransaction.objects.get(agreement=self.agreement)
        self.assertEqual(escrow.escrow_status, "pending")
        self.assertEqual(escrow.total_amount, Decimal("18000.00"))

        completion = self.caretaker_client.post(
            f"/api/agreement/{self.agreement.agreement_id}/request-completion/"
        )
        self.assertEqual(completion.status_code, 400)
        self.assertFalse(
            Notification.objects.filter(
                user=self.careseeker,
                message__contains="Work can begin",
            ).exists()
        )

    def test_terminate_before_funding_cancels_escrow(self):
        self.caretaker_client.post(
            f"/api/agreement/{self.agreement.agreement_id}/accept/"
        )
        response = self.seeker_client.post(
            f"/api/agreement/{self.agreement.agreement_id}/terminate/",
            {"reason": "Plans changed before funding."},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.agreement.refresh_from_db()
        self.assertEqual(self.agreement.agreement_status, "terminated")
        escrow = EscrowTransaction.objects.get(agreement=self.agreement)
        self.assertEqual(escrow.escrow_status, "cancelled")

    def test_backfill_moves_only_unfunded_active_agreements(self):
        unfunded = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Unfunded",
            agreed_price=Decimal("18000.00"),
            agreement_status="active",
        )
        funded = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Funded",
            agreed_price=Decimal("19000.00"),
            agreement_status="active",
        )
        funded_escrow = EscrowTransaction.objects.create(
            agreement=funded,
            total_amount=Decimal("19000.00"),
            platform_fee=Decimal("0.00"),
            escrow_status="held",
        )
        Payment.objects.create(
            escrow=funded_escrow,
            gateway="sandbox",
            payment_method="sandbox",
            amount=Decimal("19000.00"),
            status="completed",
        )

        call_command("backfill_escrow_gating")

        unfunded.refresh_from_db()
        funded.refresh_from_db()
        self.assertEqual(unfunded.agreement_status, "awaiting_payment")
        self.assertEqual(
            EscrowTransaction.objects.get(agreement=unfunded).escrow_status,
            "pending",
        )
        self.assertEqual(funded.agreement_status, "active")


class PayoutFlowTests(TestCase):
    def setUp(self):
        self.careseeker = User.objects.create_user(
            phone="9900000051",
            email="seeker@payout.test",
            name="Payout Seeker",
            password="TestPass123!",
            role="careseeker",
        )
        self.caretaker = User.objects.create_user(
            phone="9900000052",
            email="caretaker@payout.test",
            name="Payout Caretaker",
            password="TestPass123!",
            role="caretaker",
        )
        self.admin = User.objects.create_superuser(
            phone="9900000053",
            email="admin@payout.test",
            name="Payout Admin",
            password="TestPass123!",
        )
        self.profile = UserProfile.objects.create(user=self.caretaker, hourly_rate=0)
        self.vacancy = Vacancy.objects.create(
            title="Released care role",
            description="Role for payout tests.",
            location="Kathmandu",
            salary=15000,
            posted_by=self.careseeker,
        )
        self.agreement = Agreement.objects.create(
            vacancy=self.vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=Decimal("15000.00"),
            agreement_status="completed",
        )
        self.escrow = EscrowTransaction.objects.create(
            agreement=self.agreement,
            total_amount=Decimal("15000.00"),
            platform_fee=Decimal("0.00"),
            escrow_status="released",
        )
        self.payment = Payment.objects.create(
            escrow=self.escrow,
            gateway="sandbox",
            payment_method="sandbox",
            amount=Decimal("15000.00"),
            status="completed",
            paid_at=timezone.now(),
            release_date=timezone.now(),
        )
        self.caretaker_client = APIClient()
        self.caretaker_client.force_authenticate(user=self.caretaker)
        self.seeker_client = APIClient()
        self.seeker_client.force_authenticate(user=self.careseeker)
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)

    def request_payout(self, amount="5000", method="esewa"):
        return self.caretaker_client.post(
            "/api/payments/payouts/",
            {
                "amount": amount,
                "method": method,
                "account_name": "Payout Caretaker",
                "account_number": "9800000000",
            },
            format="json",
        )

    def test_earnings_summary_and_request_validation(self):
        held_vacancy = Vacancy.objects.create(
            title="Held care role",
            description="Held role.",
            location="Kathmandu",
            salary=3000,
            posted_by=self.careseeker,
        )
        held_agreement = Agreement.objects.create(
            vacancy=held_vacancy,
            caretaker=self.profile,
            careseeker=self.careseeker,
            final_text="Text",
            agreed_price=Decimal("3000.00"),
            agreement_status="active",
        )
        held_escrow = EscrowTransaction.objects.create(
            agreement=held_agreement,
            total_amount=Decimal("3000.00"),
            platform_fee=Decimal("0.00"),
            escrow_status="held",
        )
        Payment.objects.create(
            escrow=held_escrow,
            gateway="sandbox",
            payment_method="sandbox",
            amount=Decimal("3000.00"),
            status="completed",
            paid_at=timezone.now(),
        )

        earnings = self.caretaker_client.get("/api/payments/earnings/")
        self.assertEqual(earnings.status_code, 200, earnings.data)
        self.assertEqual(earnings.data["released_total"], "15000.00")
        self.assertEqual(earnings.data["held_total"], "3000.00")
        self.assertEqual(earnings.data["available_balance"], "15000.00")
        self.assertEqual(len(earnings.data["released_payments"]), 1)
        self.assertEqual(
            earnings.data["released_payments"][0]["vacancy_title"],
            "Released care role",
        )

        forbidden = self.seeker_client.get("/api/payments/earnings/")
        self.assertEqual(forbidden.status_code, 403)

        too_much = self.request_payout(amount="15000.01")
        self.assertEqual(too_much.status_code, 400)
        self.assertIn("available balance", too_much.data["error"].lower())

        bad_method = self.request_payout(method="cash")
        self.assertEqual(bad_method.status_code, 400)
        bad_method_again = self.request_payout(method="bank_transfer", amount="0")
        self.assertEqual(bad_method_again.status_code, 400)

        missing_account = self.caretaker_client.post(
            "/api/payments/payouts/",
            {"amount": "1000", "method": "esewa", "account_name": "", "account_number": ""},
            format="json",
        )
        self.assertEqual(missing_account.status_code, 400)

        seeker_attempt = self.seeker_client.post(
            "/api/payments/payouts/",
            {
                "amount": "1000",
                "method": "esewa",
                "account_name": "Seeker",
                "account_number": "123",
            },
            format="json",
        )
        self.assertEqual(seeker_attempt.status_code, 403)

        created = self.request_payout(amount="5000")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["status"], "requested")
        self.assertEqual(created.data["method_label"], "eSewa")
        self.assertEqual(created.data["caretaker_name"], self.caretaker.name)
        self.assertTrue(
            Notification.objects.filter(
                user=self.admin,
                message__contains="New payout request",
            ).exists()
        )

        after = self.caretaker_client.get("/api/payments/earnings/")
        self.assertEqual(after.data["pending_total"], "5000.00")
        self.assertEqual(after.data["available_balance"], "10000.00")

        exceeding = self.request_payout(amount="10000.01")
        self.assertEqual(exceeding.status_code, 400)

    def test_admin_payout_workflow_and_audit(self):
        from accounts.models import AdminActionLog

        created = self.request_payout(amount="5000")
        payout_id = created.data["payout_id"]

        forbidden_list = self.caretaker_client.get("/api/payments/admin/payouts/")
        self.assertEqual(forbidden_list.status_code, 403)

        listing = self.admin_client.get("/api/payments/admin/payouts/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data["summary"]["requested"]["count"], 1)
        self.assertEqual(listing.data["summary"]["requested"]["total"], "5000.00")
        self.assertEqual(len(listing.data["payouts"]), 1)

        filtered = self.admin_client.get("/api/payments/admin/payouts/?status=paid")
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(filtered.data["payouts"], [])

        forbidden_update = self.caretaker_client.patch(
            f"/api/payments/admin/payouts/{payout_id}/",
            {"status": "paid"},
            format="json",
        )
        self.assertEqual(forbidden_update.status_code, 403)

        invalid_status = self.admin_client.patch(
            f"/api/payments/admin/payouts/{payout_id}/",
            {"status": "bogus"},
            format="json",
        )
        self.assertEqual(invalid_status.status_code, 400)

        processing = self.admin_client.patch(
            f"/api/payments/admin/payouts/{payout_id}/",
            {"status": "processing"},
            format="json",
        )
        self.assertEqual(processing.status_code, 200, processing.data)
        self.assertEqual(processing.data["status"], "processing")
        self.assertEqual(processing.data["processed_by_name"], self.admin.name)

        paid = self.admin_client.patch(
            f"/api/payments/admin/payouts/{payout_id}/",
            {"status": "paid", "note": "Sent via eSewa"},
            format="json",
        )
        self.assertEqual(paid.status_code, 200, paid.data)
        self.assertEqual(paid.data["status"], "paid")
        self.assertIsNotNone(paid.data["processed_at"])
        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="payout_paid",
                target_entity=payout_id,
            ).exists()
        )
        self.assertTrue(
            Notification.objects.filter(
                user=self.caretaker,
                message__contains="marked paid",
            ).exists()
        )

        finalised = self.admin_client.patch(
            f"/api/payments/admin/payouts/{payout_id}/",
            {"status": "rejected"},
            format="json",
        )
        self.assertEqual(finalised.status_code, 400)

        second = self.request_payout(amount="1000", method="bank_transfer")
        self.assertEqual(second.status_code, 201, second.data)
        second_id = second.data["payout_id"]

        rejected = self.admin_client.patch(
            f"/api/payments/admin/payouts/{second_id}/",
            {"status": "rejected", "rejection_reason": "Wrong account number"},
            format="json",
        )
        self.assertEqual(rejected.status_code, 200, rejected.data)
        self.assertEqual(rejected.data["status"], "rejected")
        self.assertEqual(rejected.data["rejection_reason"], "Wrong account number")
        self.assertTrue(
            AdminActionLog.objects.filter(
                admin=self.admin,
                action_type="payout_rejected",
                target_entity=second_id,
            ).exists()
        )
        self.assertTrue(
            Notification.objects.filter(
                user=self.caretaker,
                message__contains="Wrong account number",
            ).exists()
        )

        earnings = self.caretaker_client.get("/api/payments/earnings/")
        self.assertEqual(earnings.data["paid_total"], "5000.00")
        self.assertEqual(earnings.data["pending_total"], "0.00")
        self.assertEqual(earnings.data["available_balance"], "10000.00")
