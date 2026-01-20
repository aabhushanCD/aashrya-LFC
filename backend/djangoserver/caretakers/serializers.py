# serializers.py
from rest_framework import serializers
from .models import CaretakerProfile

class CaretakerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CaretakerProfile
        fields = [
            "document",
            "location",
            "latitude",
            "longitude",
        ]
