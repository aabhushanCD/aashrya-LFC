from django.core.management.base import BaseCommand
from django.db import transaction

from agreement.models import Agreement
from payments.models import EscrowTransaction, Payment
from payments.services import calculate_platform_fee


class Command(BaseCommand):
    help = (
        "Move unfunded active agreements to awaiting_payment and ensure they "
        "have a pending escrow record."
    )

    def handle(self, *args, **options):
        moved = 0
        for agreement in Agreement.objects.filter(agreement_status="active"):
            escrow = EscrowTransaction.objects.filter(agreement=agreement).first()
            has_completed_payment = Payment.objects.filter(
                escrow__agreement=agreement,
                status="completed",
            ).exists()
            is_funded = has_completed_payment or (
                bool(escrow) and escrow.escrow_status == "released"
            )

            if is_funded:
                continue

            with transaction.atomic():
                agreement.agreement_status = "awaiting_payment"
                agreement.save(update_fields=["agreement_status"])

                if escrow is None:
                    EscrowTransaction.objects.create(
                        agreement=agreement,
                        total_amount=agreement.agreed_price,
                        platform_fee=calculate_platform_fee(agreement.agreed_price),
                        escrow_status="pending",
                    )
                else:
                    escrow.total_amount = agreement.agreed_price
                    escrow.platform_fee = calculate_platform_fee(agreement.agreed_price)
                    escrow.escrow_status = "pending"
                    escrow.save(
                        update_fields=["total_amount", "platform_fee", "escrow_status"]
                    )
            moved += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Moved {moved} unfunded active agreement(s) to awaiting_payment."
            )
        )
