# from rest_framework import serializers
# from accounts.models import Location

# class LocationSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Location
#         fields = ['latitude', 'longitude', 'address', 'radius_km']

# search/serializers.py
from rest_framework import serializers

class CaretakerSearchResultSerializer(serializers.Serializer):
    caretaker_id = serializers.CharField()
    name = serializers.CharField()
    rating = serializers.DecimalField(max_digits=3, decimal_places=2)
    hourly_rate = serializers.DecimalField(max_digits=10, decimal_places=2)
    distance_km = serializers.FloatField()
    address = serializers.CharField()
