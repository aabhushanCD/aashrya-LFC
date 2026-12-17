from django.contrib import admin

from .models import EscrowTransaction, Payment, PayoutRequest


@admin.register(EscrowTransaction)
class EscrowTransactionAdmin(admin.ModelAdmin):
    list_display = ("escrow_id", "agreement", "total_amount", "platform_fee", "escrow_status")
    list_filter = ("escrow_status",)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "payment_id",
        "escrow",
        "gateway",
        "payment_method",
        "amount",
        "status",
        "created_at",
        "release_date",
    )
    list_filter = ("gateway", "status", "payment_method")
    search_fields = ("payment_id", "provider_payment_id", "provider_reference")
    readonly_fields = ("payment_id", "created_at", "updated_at")


@admin.register(PayoutRequest)
class PayoutRequestAdmin(admin.ModelAdmin):
    list_display = (
        "payout_id",
        "caretaker",
        "amount",
        "method",
        "status",
        "requested_at",
        "processed_at",
        "processed_by",
    )
    list_filter = ("status", "method")
    search_fields = ("caretaker__user__name", "account_name", "account_number")
    readonly_fields = ("payout_id", "requested_at", "updated_at")
