from django.contrib import admin

from .models import Message, Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "reviewer", "reviewee", "job", "rating", "is_visible", "created_at")
    list_filter = ("rating", "is_visible")
    search_fields = ("reviewer__name", "reviewee__name", "comment")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("message_id", "sender", "receiver", "sent_at")
    search_fields = ("sender__name", "receiver__name", "content")
    readonly_fields = ("message_id", "sent_at")
