from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.db import migrations


def calculate_fee(amount):
    percent = Decimal(str(getattr(settings, "PAYMENT_PLATFORM_FEE_PERCENT", 0) or 0))
    return (Decimal(str(amount)) * percent / Decimal("100")).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


def backfill_unfunded_active_agreements(apps, schema_editor):
    Agreement = apps.get_model("agreement", "Agreement")
    EscrowTransaction = apps.get_model("payments", "EscrowTransaction")
    Payment = apps.get_model("payments", "Payment")

    for agreement in Agreement.objects.filter(agreement_status="active"):
        escrow = EscrowTransaction.objects.filter(agreement_id=agreement.agreement_id).first()
        has_completed_payment = Payment.objects.filter(
            escrow__agreement_id=agreement.agreement_id,
            status="completed",
        ).exists()
        is_funded = has_completed_payment or (
            escrow is not None and escrow.escrow_status == "released"
        )
        if is_funded:
            continue

        agreement.agreement_status = "awaiting_payment"
        agreement.save(update_fields=["agreement_status"])

        if escrow is None:
            EscrowTransaction.objects.create(
                agreement_id=agreement.agreement_id,
                total_amount=agreement.agreed_price,
                platform_fee=calculate_fee(agreement.agreed_price),
                escrow_status="pending",
            )
        else:
            escrow.total_amount = agreement.agreed_price
            escrow.platform_fee = calculate_fee(agreement.agreed_price)
            escrow.escrow_status = "pending"
            escrow.save(
                update_fields=["total_amount", "platform_fee", "escrow_status"]
            )


class Migration(migrations.Migration):

    dependencies = [
        ("agreement", "0003_alter_agreement_agreement_status"),
        ("payments", "0003_alter_escrowtransaction_escrow_status"),
    ]

    operations = [
        migrations.RunPython(
            backfill_unfunded_active_agreements,
            migrations.RunPython.noop,
        ),
    ]
