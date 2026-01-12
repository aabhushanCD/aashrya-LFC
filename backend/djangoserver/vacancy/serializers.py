from rest_framework import serializers
from .models import Vacancy

class VacancySerializer(serializers.ModelSerializer):
    
    requirements = serializers.ListField(
    child=serializers.CharField(),
    allow_empty=True
    )

    class Meta:
        model = Vacancy
        fields = '__all__'
        read_only_fields = ['created_at', 'posted_by']