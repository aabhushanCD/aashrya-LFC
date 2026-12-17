from decimal import Decimal

import requests

from .base import (
    InitiationResult,
    PaymentGateway,
    PaymentGatewayError,
    PaymentMethodOption,
    RefundResult,
    VerificationResult,
)

ZERO_DECIMAL_CURRENCIES = {
    "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg",
    "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf",
}


class StripeGateway(PaymentGateway):
    code = "stripe"
    name = "Stripe"
    methods = (
        PaymentMethodOption("card", "Credit / Debit Card"),
    )

    def required_config_keys(self):
        return ("secret_key",)

    def _api_base(self):
        return str(self.config.get("api_base") or "https://api.stripe.com/v1").rstrip("/")

    def _currency(self):
        return str(self.config.get("currency") or "usd").lower()

    def _headers(self):
        return {"Authorization": f"Bearer {self.config['secret_key']}"}

    def _unit_amount(self, amount):
        currency = self._currency()
        value = Decimal(str(amount))
        if currency in ZERO_DECIMAL_CURRENCIES:
            return int(value.to_integral_value())
        return int((value * 100).to_integral_value())

    @staticmethod
    def _parse_response(response, action):
        try:
            payload = response.json()
        except ValueError:
            payload = {}
        if response.status_code >= 400:
            error = payload.get("error") or {}
            detail = error.get("message") if isinstance(error, dict) else None
            raise PaymentGatewayError(
                f"Stripe failed to {action}: {detail or response.text}"
            )
        return payload

    def initiate(self, *, payment, escrow, agreement, return_url, cancel_url=""):
        self.require_config()
        data = {
            "mode": "payment",
            "success_url": return_url,
            "cancel_url": cancel_url or return_url,
            "client_reference_id": str(payment.payment_id),
            "line_items[0][quantity]": 1,
            "line_items[0][price_data][currency]": self._currency(),
            "line_items[0][price_data][unit_amount]": self._unit_amount(payment.amount),
            "line_items[0][price_data][product_data][name]": (
                f"Agreement payment {agreement.agreement_id}"
            ),
            "metadata[payment_id]": str(payment.payment_id),
            "metadata[agreement_id]": str(agreement.agreement_id),
        }
        try:
            response = requests.post(
                f"{self._api_base()}/checkout/sessions",
                data=data,
                headers=self._headers(),
                timeout=20,
            )
        except requests.RequestException as exc:
            raise PaymentGatewayError(f"Could not reach Stripe: {exc}") from exc

        payload = self._parse_response(response, "create checkout session")
        if not payload.get("url") or not payload.get("id"):
            raise PaymentGatewayError("Stripe did not return a checkout URL.")

        return InitiationResult(
            provider_payment_id=str(payload["id"]),
            redirect_url=str(payload["url"]),
            payload=payload,
        )

    def verify(self, *, payment, data):
        self.require_config()
        session_id = data.get("session_id") or payment.provider_payment_id
        if not session_id:
            return VerificationResult(
                success=False,
                status="failed",
                failure_reason="Missing Stripe checkout session id.",
            )

        try:
            response = requests.get(
                f"{self._api_base()}/checkout/sessions/{session_id}",
                headers=self._headers(),
                timeout=20,
            )
        except requests.RequestException as exc:
            raise PaymentGatewayError(f"Could not reach Stripe: {exc}") from exc

        payload = self._parse_response(response, "verify checkout session")
        payment_status = str(payload.get("payment_status") or "").lower()
        session_status = str(payload.get("status") or "").lower()

        if payment_status == "paid":
            amount_total = payload.get("amount_total")
            if amount_total is not None and int(amount_total) != self._unit_amount(payment.amount):
                return VerificationResult(
                    success=False,
                    status="failed",
                    failure_reason="Stripe payment amount does not match the expected amount.",
                    payload=payload,
                )
            return VerificationResult(
                success=True,
                status="completed",
                provider_payment_id=str(session_id),
                provider_reference=str(payload.get("payment_intent") or ""),
                payload=payload,
            )

        if session_status == "expired":
            return VerificationResult(
                success=False,
                status="failed",
                provider_payment_id=str(session_id),
                failure_reason="Stripe checkout session expired.",
                payload=payload,
            )

        return VerificationResult(
            success=False,
            status="pending",
            provider_payment_id=str(session_id),
            payload=payload,
        )

    def refund(self, *, payment, amount=None, reason=""):
        self.require_config()
        payment_intent = payment.provider_reference
        if not payment_intent:
            raise PaymentGatewayError(
                "Stripe payment has no payment intent reference to refund.",
                status_code=400,
            )
        refund_amount = payment.amount if amount is None else amount
        data = {
            "payment_intent": payment_intent,
            "amount": self._unit_amount(refund_amount),
        }
        try:
            response = requests.post(
                f"{self._api_base()}/refunds",
                data=data,
                headers=self._headers(),
                timeout=20,
            )
        except requests.RequestException as exc:
            raise PaymentGatewayError(f"Could not reach Stripe: {exc}") from exc

        payload = self._parse_response(response, "refund payment")
        return RefundResult(
            success=True,
            status="refunded",
            provider_reference=str(payload.get("id") or ""),
            payload=payload,
        )
