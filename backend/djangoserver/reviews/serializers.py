from rest_framework import serializers
from django.contrib.auth import get_user_model

from reviews.models import Review

User = get_user_model()


class ReviewSerializer(serializers.ModelSerializer):
    reviewer = serializers.StringRelatedField(read_only=True)
    reviewee = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all()
    )

    class Meta:
        model = Review
        fields = [
            "review_id",
            "reviewer",
            "reviewee",
            "rating",
            "comment",
            "created_at",
        ]
        read_only_fields = [
            "review_id",
            "reviewer",
            "created_at",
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
