from django.contrib import admin

from .models import EscrowTransaction, Payment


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
