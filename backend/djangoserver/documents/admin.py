from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("document_id", "user", "document_type", "status", "uploaded_at", "reviewed_by")
    list_filter = ("document_type", "status")
    search_fields = ("user__name", "user__email")
    readonly_fields = ("document_id", "uploaded_at")
