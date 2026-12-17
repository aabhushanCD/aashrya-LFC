from django.contrib import admin

from .models import EscrowTransaction, Payment


@admin.register(EscrowTransaction)
class EscrowTransactionAdmin(admin.ModelAdmin):
    list_display = ("escrow_id", "agreement", "total_amount", "platform_fee", "escrow_status")
    list_filter = ("escrow_status",)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("payment_id", "escrow", "payment_method", "paid_at", "release_date")
    list_filter = ("payment_method",)
