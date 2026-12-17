import base64
import hashlib
import hmac
import json
from decimal import Decimal, InvalidOperation

import requests

from .base import (
    InitiationResult,
    PaymentGateway,
    PaymentGatewayError,
    PaymentMethodOption,
    VerificationResult,
)


class EsewaGateway(PaymentGateway):
    code = "esewa"
    name = "eSewa"
    methods = (
        PaymentMethodOption("esewa_wallet", "eSewa Wallet"),
    )

    def required_config_keys(self):
        return ("product_code", "secret_key", "form_url", "status_url")

    def _sign(self, message):
        digest = hmac.new(
            str(self.config["secret_key"]).encode("utf-8"),
            message.encode("utf-8"),
            hashlib.sha256,
        ).digest()
        return base64.b64encode(digest).decode("utf-8")

    @staticmethod
    def _format_amount(amount):
        return str(Decimal(str(amount)).quantize(Decimal("0.01")))

    @staticmethod
    def _amounts_match(expected, received):
        try:
            return Decimal(str(expected)) == Decimal(str(received))
        except (InvalidOperation, TypeError, ValueError):
            return False

    def initiate(self, *, payment, escrow, agreement, return_url, cancel_url=""):
        self.require_config()
        amount = self._format_amount(payment.amount)
        product_code = str(self.config["product_code"])
        transaction_uuid = str(payment.payment_id)
        fields = {
            "amount": amount,
            "tax_amount": "0",
            "total_amount": amount,
            "transaction_uuid": transaction_uuid,
            "product_code": product_code,
            "product_service_charge": "0",
            "product_delivery_charge": "0",
            "success_url": return_url,
            "failure_url": cancel_url or return_url,
            "signed_field_names": "total_amount,transaction_uuid,product_code",
        }
        message = (
            f"total_amount={fields['total_amount']},"
            f"transaction_uuid={fields['transaction_uuid']},"
            f"product_code={fields['product_code']}"
        )
        fields["signature"] = self._sign(message)

        return InitiationResult(
            provider_payment_id=transaction_uuid,
            form_url=str(self.config["form_url"]),
            form_fields=fields,
            payload={"form_url": str(self.config["form_url"]), "form_fields": fields},
        )

    def verify(self, *, payment, data):
        self.require_config()
        product_code = str(self.config["product_code"])
        raw = data.get("data")
        if raw:
            try:
                decoded = base64.b64decode(str(raw)).decode("utf-8")
                payload = json.loads(decoded)
            except Exception:
                return VerificationResult(
                    success=False,
                    status="failed",
                    failure_reason="Invalid eSewa callback payload.",
                )

            signed_fields = str(payload.get("signed_field_names") or "")
            if signed_fields:
                message = ",".join(
                    f"{field}={payload.get(field, '')}"
                    for field in signed_fields.split(",")
                )
                expected = self._sign(message)
                if not hmac.compare_digest(expected, str(payload.get("signature") or "")):
                    return VerificationResult(
                        success=False,
                        status="failed",
                        failure_reason="Invalid eSewa callback signature.",
                        payload=payload,
                    )

            return self._result_from_payload(
                payment=payment,
                payload=payload,
                product_code=product_code,
            )

        params = {
            "product_code": product_code,
            "total_amount": self._format_amount(payment.amount),
            "transaction_uuid": str(payment.payment_id),
        }
        try:
            response = requests.get(
                str(self.config["status_url"]),
                params=params,
                timeout=20,
            )
        except requests.RequestException as exc:
            raise PaymentGatewayError(f"Could not reach eSewa: {exc}") from exc

        try:
            payload = response.json()
        except ValueError:
            payload = {}
        if response.status_code >= 400:
            detail = payload.get("error_message") or payload.get("detail") or response.text
            raise PaymentGatewayError(f"eSewa failed to verify payment: {detail}")

        return self._result_from_payload(
            payment=payment,
            payload=payload,
            product_code=product_code,
        )

    def _result_from_payload(self, *, payment, payload, product_code):
        raw_status = str(payload.get("status") or "").upper()
        transaction_uuid = str(payload.get("transaction_uuid") or "")
        payload_product_code = str(payload.get("product_code") or product_code)

        if raw_status == "COMPLETE":
            if transaction_uuid != str(payment.payment_id):
                return VerificationResult(
                    success=False,
                    status="failed",
                    failure_reason="eSewa transaction does not match this payment.",
                    payload=payload,
                )
            if payload_product_code != product_code:
                return VerificationResult(
                    success=False,
                    status="failed",
                    failure_reason="eSewa product code does not match.",
                    payload=payload,
                )
            if not self._amounts_match(payment.amount, payload.get("total_amount")):
                return VerificationResult(
                    success=False,
                    status="failed",
                    failure_reason="eSewa payment amount does not match the expected amount.",
                    payload=payload,
                )
            return VerificationResult(
                success=True,
                status="completed",
                provider_payment_id=transaction_uuid,
                provider_reference=str(payload.get("transaction_code") or ""),
                payload=payload,
            )

        if raw_status in {"PENDING", "INITIATED"}:
            return VerificationResult(
                success=False,
                status="pending",
                provider_payment_id=transaction_uuid,
                payload=payload,
            )

        return VerificationResult(
            success=False,
            status="failed",
            provider_payment_id=transaction_uuid,
            failure_reason=f"eSewa reported status: {raw_status or 'unknown'}.",
            payload=payload,
        )
