from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Application


class ApplicationSerializer(serializers.ModelSerializer):
    message = serializers.CharField(required=False, allow_blank=True)
    caretaker_name = serializers.CharField(
        source="caretaker.name",
        read_only=True,
    )
    caretaker_email = serializers.EmailField(
        source="caretaker.email",
        read_only=True,
    )
    caretaker_phone = serializers.CharField(
        source="caretaker.phone",
        read_only=True,
    )
    vacancy_title = serializers.CharField(
        source="vacancy.title",
        read_only=True,
    )
    vacancy_salary = serializers.IntegerField(
        source="vacancy.salary",
        read_only=True,
    )
    caretaker_details = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = [
            "id",
            "vacancy",
            "vacancy_title",
            "vacancy_salary",
            "caretaker",
            "caretaker_name",
            "caretaker_email",
            "caretaker_phone",
            "caretaker_details",
            "message",
            "status",
            "applied_at",
        ]
        read_only_fields = ["caretaker", "status", "applied_at"]

    @extend_schema_field(OpenApiTypes.OBJECT)
    def get_caretaker_details(self, obj):
        profile = getattr(obj.caretaker, "user_profile", None)
        if not profile:
            return None

        location = profile.location
        return {
            "experience_years": profile.experience_years,
            "certifications": profile.certifications,
            "bio": profile.bio,
            "hourly_rate": profile.hourly_rate,
            "avg_rating": profile.avg_rating,
            "rating_count": profile.rating_count,
            "verification_status": profile.verification_status,
            "location": location.address if location else None,
        }
