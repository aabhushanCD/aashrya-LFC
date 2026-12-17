from django.contrib import admin

from .models import Agreement, AgreementTemplate


@admin.register(AgreementTemplate)
class AgreementTemplateAdmin(admin.ModelAdmin):
    list_display = ("title", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("title", "body")


@admin.register(Agreement)
class AgreementAdmin(admin.ModelAdmin):
    list_display = (
        "agreement_id",
        "vacancy",
        "caretaker",
        "careseeker",
        "agreed_price",
        "agreement_status",
        "created_at",
    )
    list_filter = ("agreement_status",)
    search_fields = ("vacancy__title", "caretaker__user__name", "careseeker__name")
    readonly_fields = ("agreement_id", "created_at")
