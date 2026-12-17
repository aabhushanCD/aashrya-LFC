from rest_framework import serializers


class CaretakerSearchResultSerializer(serializers.Serializer):
    caretaker_id = serializers.IntegerField()
    name = serializers.CharField()
    rating = serializers.FloatField()
    hourly_rate = serializers.DecimalField(max_digits=10, decimal_places=2)
    distance_km = serializers.FloatField()
    address = serializers.CharField()
    avatar_url = serializers.CharField(allow_blank=True)
