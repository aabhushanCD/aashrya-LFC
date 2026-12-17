from django.contrib import admin

from .models import Location


@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    list_display = ("user", "address", "latitude", "longitude")
    search_fields = ("user__name", "user__email", "address")
