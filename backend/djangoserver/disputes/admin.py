from django.contrib import admin

from .models import Dispute


@admin.register(Dispute)
class DisputeAdmin(admin.ModelAdmin):
    list_display = (
        "dispute_id",
        "agreement",
        "opened_by",
        "category",
        "priority",
        "status",
        "created_at",
    )
    list_filter = ("status", "category", "priority")
    search_fields = ("issue_description", "opened_by__name", "agreement__vacancy__title")
