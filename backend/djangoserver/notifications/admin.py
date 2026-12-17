from django.contrib import admin

from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("notification_id", "user", "message", "is_read", "created_at")
    list_filter = ("is_read",)
    search_fields = ("user__name", "message")
    readonly_fields = ("notification_id", "created_at")
