from django.contrib import admin

from .models import AdminActionLog, Availability, CareRequest, User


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


@admin.register(CareRequest)
class CareRequestAdmin(admin.ModelAdmin):
    list_display = ("request_id", "vendor", "care_type", "status", "start_date", "end_date")
    list_filter = ("care_type", "status")
    search_fields = ("vendor__name", "description")


@admin.register(AdminActionLog)
class AdminActionLogAdmin(admin.ModelAdmin):
    list_display = ("log_id", "admin", "action_type", "target_entity", "action_date")
    list_filter = ("action_type",)
    search_fields = ("admin__name", "target_entity")
    readonly_fields = ("log_id", "action_date")
