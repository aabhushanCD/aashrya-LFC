from rest_framework import serializers
from django.contrib.auth import get_user_model

from reviews.models import Review
from vacancy.models import Vacancy

User = get_user_model()


class ReviewSerializer(serializers.ModelSerializer):
    reviewer = serializers.StringRelatedField(read_only=True)
    reviewee = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all()
    )
    job = serializers.PrimaryKeyRelatedField(queryset = Vacancy.objects.all())

    class Meta:
        model = Review
        fields = [
            "id",
            "reviewer",
            "reviewee",
            "rating",
            "job",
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
        """
        Prevent self-review
        """
        request = self.context.get("request")
        if request and attrs.get("reviewee") == request.user:
            raise serializers.ValidationError(
                "You cannot review yourself."
            )
        return attrs
