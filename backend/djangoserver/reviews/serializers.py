from rest_framework import serializers
from django.contrib.auth import get_user_model

from reviews.models import Review
from vacancy.models import Vacancy

User = get_user_model()


class ReviewSerializer(serializers.ModelSerializer):
    reviewer = serializers.IntegerField(source="reviewer_id", read_only=True)
    reviewer_name = serializers.CharField(source="reviewer.name", read_only=True)
    reviewee = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    reviewee_name = serializers.CharField(source="reviewee.name", read_only=True)
    job = serializers.PrimaryKeyRelatedField(queryset=Vacancy.objects.all())
    job_title = serializers.CharField(source="job.title", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id",
            "reviewer",
            "reviewer_name",
            "reviewee",
            "reviewee_name",
            "rating",
            "job",
            "job_title",
            "comment",
            "created_at",
            "is_visible",
        ]
        read_only_fields = [
            "reviewer",
            "created_at",
            "id",
            "is_visible",
        ]

    def validate(self, attrs):
        """Prevent self-review."""
        request = self.context.get("request")
        if request and attrs.get("reviewee") == request.user:
            raise serializers.ValidationError(
                "You cannot review yourself."
            )
        return attrs
