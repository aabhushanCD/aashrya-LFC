from decimal import Decimal

import requests

from .base import (
    InitiationResult,
    PaymentGateway,
    PaymentGatewayError,
    PaymentMethodOption,
    VerificationResult,
)


class KhaltiGateway(PaymentGateway):
    code = "khalti"
    name = "Khalti"
    methods = (
        PaymentMethodOption("khalti_wallet", "Khalti Wallet"),
        PaymentMethodOption("ebanking", "Mobile Banking / eBanking"),
    )

    def required_config_keys(self):
        return ("secret_key",)

    def _base_url(self):
        return str(self.config.get("base_url") or "https://a.khalti.com/api/v2/").rstrip("/")

    def _headers(self):
        return {"Authorization": f"key {self.config['secret_key']}"}

    def _amount_paisa(self, amount):
        return int((Decimal(str(amount)) * 100).to_integral_value())

    def initiate(self, *, payment, escrow, agreement, return_url, cancel_url=""):
        self.require_config()
        payload = {
            "return_url": return_url,
            "website_url": self.config.get("website_url") or return_url,
            "amount": self._amount_paisa(payment.amount),
            "purchase_order_id": str(payment.payment_id),
            "purchase_order_name": f"Agreement {agreement.agreement_id}",
            "customer_info": {
                "name": agreement.careseeker.name,
                "email": agreement.careseeker.email,
                "phone": agreement.careseeker.phone,
            },
        }
        try:
            response = requests.post(
                f"{self._base_url()}/epayment/initiate/",
                json=payload,
                headers=self._headers(),
                timeout=20,
            )
        except requests.RequestException as exc:
            raise PaymentGatewayError(f"Could not reach Khalti: {exc}") from exc

        data = self._parse_response(response, "initiate payment")
        payment_url = data.get("payment_url")
        pid = data.get("pid")
        if not payment_url or not pid:
            raise PaymentGatewayError("Khalti did not return a payment URL.")

        return InitiationResult(
            provider_payment_id=str(pid),
            redirect_url=str(payment_url),
            payload=data,
        )

    def verify(self, *, payment, data):
        self.require_config()
        pid = (
            data.get("pidx")
            or data.get("pid")
            or payment.provider_payment_id
        )
        if not pid:
            return VerificationResult(
                success=False,
                status="failed",
                failure_reason="Missing Khalti payment identifier.",
            )

        try:
            response = requests.post(
                f"{self._base_url()}/epayment/lookup/",
                json={"pid": str(pid)},
                headers=self._headers(),
                timeout=20,
            )
        except requests.RequestException as exc:
            raise PaymentGatewayError(f"Could not reach Khalti: {exc}") from exc

        payload = self._parse_response(response, "verify payment")
        raw_status = str(payload.get("status") or "").lower()

        if raw_status in {"completed", "complete"}:
            expected = self._amount_paisa(payment.amount)
            total_amount = payload.get("total_amount")
            if total_amount is not None and int(total_amount) != expected:
                return VerificationResult(
                    success=False,
                    status="failed",
                    failure_reason="Khalti payment amount does not match the expected amount.",
                    payload=payload,
                )
            return VerificationResult(
                success=True,
                status="completed",
                provider_payment_id=str(pid),
                provider_reference=str(
                    payload.get("transaction_id") or payload.get("idx") or ""
                ),
                payload=payload,
            )

        if raw_status in {"pending", "initiated"}:
            return VerificationResult(
                success=False,
                status="pending",
                provider_payment_id=str(pid),
                payload=payload,
            )

        return VerificationResult(
            success=False,
            status="failed",
            provider_payment_id=str(pid),
            failure_reason=f"Khalti reported status: {raw_status or 'unknown'}.",
            payload=payload,
        )

    @staticmethod
    def _parse_response(response, action):
        try:
            payload = response.json()
        except ValueError:
            payload = {}
        if response.status_code >= 400:
            detail = payload.get("detail") or payload.get("error_key") or response.text
            raise PaymentGatewayError(f"Khalti failed to {action}: {detail}")
        return payload
