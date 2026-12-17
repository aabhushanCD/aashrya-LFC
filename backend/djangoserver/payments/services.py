from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.utils import timezone

from notifications.services import notify
from .gateways import PaymentGatewayError, get_gateway
from .models import EscrowTransaction, Payment

PAYABLE_AGREEMENT_STATUSES = {"active", "completion_requested"}


def calculate_platform_fee(amount) -> Decimal:
    percent = Decimal(str(getattr(settings, "PAYMENT_PLATFORM_FEE_PERCENT", 0) or 0))
    fee = (Decimal(str(amount)) * percent / Decimal("100")).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )
    return fee


def ensure_escrow(agreement) -> EscrowTransaction:
    escrow, _ = EscrowTransaction.objects.get_or_create(
        agreement=agreement,
        defaults={
            "total_amount": agreement.agreed_price,
            "platform_fee": calculate_platform_fee(agreement.agreed_price),
            "escrow_status": "held",
        },
    )
    return escrow


def initiate_payment(
    *,
    agreement,
    user,
    gateway_code: str,
    method: str,
    return_url: str,
    cancel_url: str = "",
):
    if agreement.careseeker_id != user.id:
        raise PaymentGatewayError(
            "Only the careseeker can pay for this agreement.",
            status_code=403,
        )
    if agreement.agreement_status not in PAYABLE_AGREEMENT_STATUSES:
        raise PaymentGatewayError(
            "Payments can only be made for active agreements.",
            status_code=400,
        )

    escrow = ensure_escrow(agreement)
    if Payment.objects.filter(escrow=escrow, status="completed").exists():
        raise PaymentGatewayError(
            "This agreement has already been paid.",
            status_code=400,
        )

    gateway = get_gateway(gateway_code)
    if method not in gateway.supported_method_codes():
        raise PaymentGatewayError(
            "Unsupported payment method for this gateway.",
            status_code=400,
        )

    payment = Payment.objects.create(
        escrow=escrow,
        gateway=gateway.code,
        payment_method=method,
        amount=escrow.total_amount,
        status="initiated",
    )

    resolved_return_url = f"{return_url.rstrip('/')}/{payment.payment_id}"
    resolved_cancel_url = cancel_url or resolved_return_url

    try:
        result = gateway.initiate(
            payment=payment,
            escrow=escrow,
            agreement=agreement,
            return_url=resolved_return_url,
            cancel_url=resolved_cancel_url,
        )
    except PaymentGatewayError as exc:
        payment.status = "failed"
        payment.failure_reason = str(exc)
        payment.save(update_fields=["status", "failure_reason", "updated_at"])
        raise

    payment.provider_payment_id = result.provider_payment_id or ""
    payment.gateway_payload = result.payload or {}
    payment.status = "pending"
    payment.save(
        update_fields=[
            "provider_payment_id",
            "gateway_payload",
            "status",
            "updated_at",
        ]
    )
    return payment, result


def verify_payment(*, payment, data=None):
    if payment.status == "completed":
        return payment

    gateway = get_gateway(payment.gateway)
    result = gateway.verify(payment=payment, data=data or {})

    agreement = payment.escrow.agreement
    previously_completed = payment.status == "completed"

    if result.provider_payment_id:
        payment.provider_payment_id = result.provider_payment_id
    if result.provider_reference:
        payment.provider_reference = result.provider_reference
    payment.gateway_payload = {
        **(payment.gateway_payload or {}),
        **(result.payload or {}),
    }

    if result.success:
        payment.status = "completed"
        payment.paid_at = payment.paid_at or timezone.now()
        payment.failure_reason = ""
    elif result.status == "pending":
        payment.status = "pending"
    else:
        payment.status = "failed"
        payment.failure_reason = result.failure_reason or "Payment failed."

    payment.save()

    if payment.status == "completed" and not previously_completed:
        notify(
            agreement.caretaker.user,
            f'Payment for "{agreement.vacancy.title}" is complete and held in escrow.',
        )

    return payment


def release_payment(*, payment, user):
    agreement = payment.escrow.agreement
    is_admin = getattr(user, "role", None) == "admin" or getattr(
        user, "is_staff", False
    )
    if agreement.careseeker_id != user.id and not is_admin:
        raise PaymentGatewayError(
            "Only the careseeker or an admin can release this payment.",
            status_code=403,
        )
    if payment.status != "completed":
        raise PaymentGatewayError(
            "Only completed payments can be released.",
            status_code=400,
        )

    escrow = payment.escrow
    if escrow.escrow_status != "held":
        raise PaymentGatewayError(
            "Escrow is not in a releasable state.",
            status_code=400,
        )

    payment.release_date = timezone.now()
    payment.save(update_fields=["release_date", "updated_at"])
    escrow.escrow_status = "released"
    escrow.save(update_fields=["escrow_status"])

    notify(
        agreement.caretaker.user,
        f'Payment for "{agreement.vacancy.title}" has been released to you.',
    )
    return payment


def refund_payment(*, payment, user, reason: str = ""):
    is_admin = getattr(user, "role", None) == "admin" or getattr(
        user, "is_staff", False
    )
    if not is_admin:
        raise PaymentGatewayError(
            "Only admins can refund payments.",
            status_code=403,
        )
    if payment.status != "completed":
        raise PaymentGatewayError(
            "Only completed payments can be refunded.",
            status_code=400,
        )

    escrow = payment.escrow
    if escrow.escrow_status == "released":
        raise PaymentGatewayError(
            "Released payments cannot be refunded.",
            status_code=400,
        )

    gateway = get_gateway(payment.gateway)
    result = gateway.refund(
        payment=payment,
        amount=payment.amount,
        reason=reason,
    )
    if not result.success:
        raise PaymentGatewayError(
            result.failure_reason or "Refund failed.",
            status_code=400,
        )

    payment.status = "refunded"
    payment.gateway_payload = {
        **(payment.gateway_payload or {}),
        **(result.payload or {}),
    }
    if result.provider_reference:
        payment.provider_reference = result.provider_reference
    payment.save()

    escrow.escrow_status = "refunded"
    escrow.save(update_fields=["escrow_status"])

    agreement = escrow.agreement
    notify(
        agreement.careseeker,
        f'Payment for "{agreement.vacancy.title}" has been refunded.',
    )
    return payment
