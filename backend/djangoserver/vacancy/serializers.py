from rest_framework import serializers

from .models import Vacancy


class VacancySerializer(serializers.ModelSerializer):
    requirements = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=True,
    )
    posted_by_name = serializers.CharField(
        source="posted_by.name",
        read_only=True,
    )

    class Meta:
        model = Vacancy
        fields = [
            "id",
            "title",
            "description",
            "requirements",
            "location",
            "salary",
            "posted_by",
            "posted_by_name",
            "created_at",
            "status",
            "work_type",
        ]
        read_only_fields = ["created_at", "posted_by"]
