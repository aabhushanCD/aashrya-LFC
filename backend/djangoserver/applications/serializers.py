from rest_framework import serializers
from .models import Application


class ApplicationSerializer(serializers.ModelSerializer):
    message = serializers.CharField(required=False, allow_blank=True)

    caretaker_name = serializers.CharField(
        source="caretaker.name",
        read_only=True
    )

    vacancy_title = serializers.CharField(
        source="vacancy.title",
        read_only=True
    )

    class Meta:
        model = Application
        fields = [
            "id",
            "vacancy",
            "vacancy_title",
            "caretaker",
            "caretaker_name",
            "message",
            "status",
            "applied_at",
        ]
        read_only_fields = [
            "caretaker",
            "status",
            "applied_at"
        ]