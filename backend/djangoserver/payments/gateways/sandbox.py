from .base import (
    InitiationResult,
    PaymentGateway,
    PaymentMethodOption,
    RefundResult,
    VerificationResult,
)


class SandboxGateway(PaymentGateway):
    """Local test gateway that simulates checkout without external network calls."""

    code = "sandbox"
    name = "Sandbox (Test Mode)"
    methods = (
        PaymentMethodOption("sandbox", "Sandbox Test Checkout"),
    )

    def required_config_keys(self):
        return ()

    def _base_url(self):
        return str(self.config.get("base_url") or "http://localhost:8000").rstrip("/")

    def initiate(self, *, payment, escrow, agreement, return_url, cancel_url=""):
        provider_payment_id = f"sandbox_{payment.payment_id}"
        return InitiationResult(
            provider_payment_id=provider_payment_id,
            redirect_url=(
                f"{self._base_url()}/api/payments/sandbox/checkout/{payment.payment_id}/"
            ),
            payload={
                "return_url": return_url,
                "cancel_url": cancel_url or return_url,
                "mode": "sandbox",
            },
        )

    def verify(self, *, payment, data):
        outcome = str(
            data.get("sandbox_result") or data.get("result") or ""
        ).strip().lower()

        if outcome in {"success", "completed", "paid"}:
            return VerificationResult(
                success=True,
                status="completed",
                provider_payment_id=(
                    payment.provider_payment_id or f"sandbox_{payment.payment_id}"
                ),
                provider_reference=f"sandbox_ref_{payment.payment_id}",
                payload={"sandbox_result": outcome},
            )

        if outcome in {"failure", "failed", "cancel", "cancelled", "canceled"}:
            return VerificationResult(
                success=False,
                status="failed",
                provider_payment_id=payment.provider_payment_id,
                failure_reason="Sandbox payment was declined.",
                payload={"sandbox_result": outcome},
            )

        return VerificationResult(
            success=False,
            status="pending",
            provider_payment_id=payment.provider_payment_id,
            payload={"sandbox_result": outcome},
        )

    def refund(self, *, payment, amount=None, reason=""):
        return RefundResult(
            success=True,
            status="refunded",
            provider_reference=f"sandbox_refund_{payment.payment_id}",
            payload={"refunded": True, "reason": reason},
        )
