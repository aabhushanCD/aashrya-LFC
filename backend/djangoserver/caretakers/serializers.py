from rest_framework import serializers

from accounts.models import Availability
from .models import UserProfile


class AvailabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Availability
        fields = ["day_of_week", "start_time", "end_time"]

    def validate(self, attrs):
        start_time = attrs.get("start_time")
        end_time = attrs.get("end_time")
        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError(
                "end_time must be later than start_time."
            )
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "experience_years",
            "certifications",
            "bio",
            "hourly_rate",
            "verification_status",
        ]
        read_only_fields = ["verification_status"]
