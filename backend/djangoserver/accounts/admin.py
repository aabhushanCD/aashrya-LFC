from django.contrib import admin

from .models import AdminActionLog, Availability, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "email", "phone", "role", "status", "is_verified", "is_active")
    list_filter = ("role", "status", "is_verified", "is_active")
    search_fields = ("name", "email", "phone")
    ordering = ("-created_at",)
    readonly_fields = ("created_at",)


@admin.register(Availability)
class AvailabilityAdmin(admin.ModelAdmin):
    list_display = ("caretaker", "day_of_week", "start_time", "end_time")
    list_filter = ("day_of_week",)
    search_fields = ("caretaker__user__name",)


@admin.register(AdminActionLog)
class AdminActionLogAdmin(admin.ModelAdmin):
    list_display = ("log_id", "admin", "action_type", "target_entity", "action_date")
    list_filter = ("action_type",)
    search_fields = ("admin__name", "target_entity")
    readonly_fields = ("log_id", "action_date")
