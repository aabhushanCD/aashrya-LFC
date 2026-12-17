from django.contrib import admin

from .models import Vacancy


@admin.register(Vacancy)
class VacancyAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "posted_by", "location", "salary", "work_type", "status", "created_at")
    list_filter = ("status", "work_type")
    search_fields = ("title", "description", "location", "posted_by__name")
