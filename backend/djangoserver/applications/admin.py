from django.contrib import admin

from .models import Application


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("id", "vacancy", "caretaker", "status", "applied_at")
    list_filter = ("status",)
    search_fields = ("vacancy__title", "caretaker__name")
