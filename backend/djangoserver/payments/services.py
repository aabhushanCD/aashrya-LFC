from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.utils import timezone

from accounts.models import AdminActionLog
from notifications.services import notify, notify_admins
from .gateways import PaymentGatewayError, get_gateway
from .models import EscrowTransaction, Payment

PAYABLE_AGREEMENT_STATUSES = {"awaiting_payment"}


def is_admin(user):
    return bool(
        user
        and getattr(user, "is_authenticated", False)
        and (getattr(user, "role", None) == "admin" or getattr(user, "is_staff", False))
    )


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
            "escrow_status": "pending",
        },
    )
    return escrow


def cancel_pending_escrow(agreement):
    escrow = EscrowTransaction.objects.filter(agreement=agreement).first()
    if not escrow:
        return
    if escrow.escrow_status != "pending":
        return
    has_completed_payment = Payment.objects.filter(
        escrow=escrow,
        status="completed",
    ).exists()
    if has_completed_payment:
        return
    escrow.escrow_status = "cancelled"
    escrow.save(update_fields=["escrow_status"])


def mark_escrow_disputed(agreement):
    escrow = EscrowTransaction.objects.filter(agreement=agreement).first()
    if escrow and escrow.escrow_status == "held":
        escrow.escrow_status = "disputed"
        escrow.save(update_fields=["escrow_status"])


def restore_escrow_held_if_clear(agreement):
    """Return a disputed escrow to held once no active disputes remain."""
    from disputes.models import Dispute

    active_exists = Dispute.objects.filter(
        agreement=agreement,
        status__in=["open", "under_review"],
    ).exists()
    if active_exists:
        return
    escrow = EscrowTransaction.objects.filter(agreement=agreement).first()
    if escrow and escrow.escrow_status == "disputed":
        escrow.escrow_status = "held"
        escrow.save(update_fields=["escrow_status"])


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
            "Escrow can only be funded after the caretaker accepts the agreement.",
            status_code=400,
        )

    escrow = ensure_escrow(agreement)
    if escrow.escrow_status in {"released", "refunded", "cancelled"}:
        raise PaymentGatewayError(
            "This escrow is no longer open for payment.",
            status_code=400,
        )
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

    escrow = payment.escrow
    agreement = escrow.agreement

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
        payment.save()

        if escrow.escrow_status in {"pending", "cancelled"}:
            escrow.escrow_status = "held"
            escrow.save(update_fields=["escrow_status"])

        if agreement.agreement_status == "awaiting_payment":
            agreement.agreement_status = "active"
            agreement.save(update_fields=["agreement_status"])
            notify(
                agreement.caretaker.user,
                f'Payment for "{agreement.vacancy.title}" is complete and held in escrow. '
                "You can start work now.",
            )
            notify(
                agreement.careseeker,
                f'Payment for "{agreement.vacancy.title}" is confirmed. '
                "The caretaker can now start work.",
            )
        elif agreement.agreement_status in {"active", "completion_requested", "completed"}:
            notify(
                agreement.caretaker.user,
                f'Payment for "{agreement.vacancy.title}" is complete and held in escrow.',
            )
        else:
            notify_admins(
                f'Payment received for agreement "{agreement.vacancy.title}" while its '
                f"status is {agreement.agreement_status}. Please review and refund if needed."
            )
        return payment

    if result.status == "pending":
        payment.status = "pending"
        payment.save(
            update_fields=[
                "status",
                "provider_payment_id",
                "provider_reference",
                "gateway_payload",
                "updated_at",
            ]
        )
        return payment

    payment.status = "failed"
    payment.failure_reason = result.failure_reason or "Payment failed."
    payment.save()
    return payment


def release_payment(*, payment, user):
    agreement = payment.escrow.agreement
    admin = is_admin(user)
    if agreement.careseeker_id != user.id and not admin:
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

    if not admin and agreement.agreement_status != "completed":
        raise PaymentGatewayError(
            "Escrow can only be released after the agreement is marked completed.",
            status_code=400,
        )
    if admin and agreement.agreement_status not in {"completed", "terminated"}:
        raise PaymentGatewayError(
            "Escrow can only be released once the agreement is completed or terminated.",
            status_code=400,
        )

    payment.release_date = timezone.now()
    payment.save(update_fields=["release_date", "updated_at"])
    escrow.escrow_status = "released"
    escrow.save(update_fields=["escrow_status"])

    if admin:
        AdminActionLog.objects.create(
            admin=user,
            action_type="payment_release",
            target_entity=str(payment.payment_id),
        )

    notify(
        agreement.caretaker.user,
        f'Payment for "{agreement.vacancy.title}" has been released to you.',
    )
    notify(
        agreement.careseeker,
        f'Payment for "{agreement.vacancy.title}" has been released to the caretaker.',
    )
    return payment


def refund_payment(*, payment, user, reason: str = ""):
    if not is_admin(user):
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
    if escrow.escrow_status not in {"held", "disputed"}:
        raise PaymentGatewayError(
            "Only held or disputed escrow payments can be refunded.",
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

    AdminActionLog.objects.create(
        admin=user,
        action_type="payment_refund",
        target_entity=str(payment.payment_id),
    )

    agreement = escrow.agreement
    notify(
        agreement.careseeker,
        f'Payment for "{agreement.vacancy.title}" has been refunded.',
    )
    notify(
        agreement.caretaker.user,
        f'Payment for "{agreement.vacancy.title}" was refunded by an administrator.',
    )
    return payment


# ==================== EARNINGS & PAYOUTS ====================

PAYOUT_METHODS = {"bank_transfer", "esewa", "khalti"}


def get_or_create_caretaker_profile(user):
    from caretakers.models import UserProfile

    profile, _ = UserProfile.objects.get_or_create(
        user=user,
        defaults={"hourly_rate": 0},
    )
    return profile


def caretaker_earnings(profile):
    from .models import PayoutRequest

    completed_payments = list(
        Payment.objects.filter(
            escrow__agreement__caretaker=profile,
            status="completed",
        ).select_related(
            "escrow",
            "escrow__agreement",
            "escrow__agreement__vacancy",
        )
    )
    released_payments = [
        payment
        for payment in completed_payments
        if payment.escrow.escrow_status == "released"
    ]
    held_payments = [
        payment
        for payment in completed_payments
        if payment.escrow.escrow_status in {"held", "disputed"}
    ]

    released_total = sum(
        (payment.amount for payment in released_payments),
        Decimal("0.00"),
    )
    held_total = sum(
        (payment.amount for payment in held_payments),
        Decimal("0.00"),
    )

    payouts = list(
        PayoutRequest.objects.filter(caretaker=profile)
        .select_related("processed_by")
        .order_by("-requested_at")
    )
    pending_payouts = [
        payout for payout in payouts if payout.status in {"requested", "processing"}
    ]
    pending_total = sum((payout.amount for payout in pending_payouts), Decimal("0.00"))
    paid_total = sum(
        (payout.amount for payout in payouts if payout.status == "paid"),
        Decimal("0.00"),
    )
    available = released_total - pending_total - paid_total
    if available < Decimal("0.00"):
        available = Decimal("0.00")

    return {
        "released_total": released_total,
        "held_total": held_total,
        "pending_total": pending_total,
        "paid_total": paid_total,
        "available_balance": available,
        "released_payments": released_payments,
        "held_payments": held_payments,
        "payouts": payouts,
    }


def request_payout(*, user, amount, method, account_name, account_number):
    from .models import PayoutRequest

    if getattr(user, "role", None) != "caretaker":
        raise PaymentGatewayError(
            "Only caretakers can request payouts.",
            status_code=403,
        )

    try:
        payout_amount = Decimal(str(amount)).quantize(Decimal("0.01"))
    except Exception as exc:
        raise PaymentGatewayError("Enter a valid payout amount.", status_code=400) from exc
    if payout_amount <= Decimal("0.00"):
        raise PaymentGatewayError("Payout amount must be greater than zero.", status_code=400)

    method = (method or "").strip().lower()
    if method not in PAYOUT_METHODS:
        raise PaymentGatewayError("Unsupported payout method.", status_code=400)

    account_name = (account_name or "").strip()
    account_number = (account_number or "").strip()
    if not account_name or not account_number:
        raise PaymentGatewayError(
            "Account name and account number are required.",
            status_code=400,
        )
    if len(account_name) > 120 or len(account_number) > 80:
        raise PaymentGatewayError("Account details are too long.", status_code=400)

    profile = get_or_create_caretaker_profile(user)
    summary = caretaker_earnings(profile)
    if payout_amount > summary["available_balance"]:
        raise PaymentGatewayError(
            f"Amount exceeds available balance of Rs. {summary['available_balance']}.",
            status_code=400,
        )

    payout = PayoutRequest.objects.create(
        caretaker=profile,
        amount=payout_amount,
        method=method,
        account_name=account_name,
        account_number=account_number,
    )
    notify_admins(
        f"New payout request of Rs. {payout.amount} from {user.name} via {method}."
    )
    return payout


def process_payout(*, payout, admin_user, status, note="", rejection_reason=""):
    if not is_admin(admin_user):
        raise PaymentGatewayError("Only admins can process payouts.", status_code=403)
    if status not in {"processing", "paid", "rejected"}:
        raise PaymentGatewayError("Invalid payout status.", status_code=400)
    if payout.status in {"paid", "rejected"}:
        raise PaymentGatewayError(
            "This payout request has already been finalised.",
            status_code=400,
        )
    if payout.status == status:
        raise PaymentGatewayError(
            "Payout request is already in this state.",
            status_code=400,
        )

    note = (note or "").strip()
    rejection_reason = (rejection_reason or "").strip()
    caretaker_user = payout.caretaker.user

    if status == "rejected":
        reason = rejection_reason or note or "Rejected by administrator."
        payout.status = "rejected"
        payout.rejection_reason = reason
        payout.note = note
        payout.processed_at = timezone.now()
        payout.processed_by = admin_user
        payout.save(
            update_fields=[
                "status",
                "rejection_reason",
                "note",
                "processed_at",
                "processed_by",
                "updated_at",
            ]
        )
        AdminActionLog.objects.create(
            admin=admin_user,
            action_type="payout_rejected",
            target_entity=str(payout.payout_id),
        )
        notify(
            caretaker_user,
            f"Your payout request for Rs. {payout.amount} was rejected: {reason}",
        )
        return payout

    if status == "processing":
        payout.status = "processing"
        payout.note = note
        payout.processed_by = admin_user
        payout.save(
            update_fields=["status", "note", "processed_by", "updated_at"]
        )
        notify(
            caretaker_user,
            f"Your payout request for Rs. {payout.amount} is being processed.",
        )
        return payout

    payout.status = "paid"
    payout.note = note
    payout.processed_at = timezone.now()
    payout.processed_by = admin_user
    payout.save(
        update_fields=[
            "status",
            "note",
            "processed_at",
            "processed_by",
            "updated_at",
        ]
    )
    AdminActionLog.objects.create(
        admin=admin_user,
        action_type="payout_paid",
        target_entity=str(payout.payout_id),
    )
    notify(
        caretaker_user,
        f"Your payout of Rs. {payout.amount} has been marked paid.",
    )
    return payout
