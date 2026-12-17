from django.contrib import admin

from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "hourly_rate", "experience_years", "avg_rating", "rating_count", "verification_status")
    list_filter = ("verification_status",)
    search_fields = ("user__name", "user__email", "user__phone", "bio")
