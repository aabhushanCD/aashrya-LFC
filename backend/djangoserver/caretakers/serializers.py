from rest_framework import serializers

from .models import UserProfile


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
