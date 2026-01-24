# # agreements/serializers.py
# from rest_framework import serializers
# from .models import Agreement
# from accounts.models import CareRequest

# class ApplyAgreementSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Agreement
#         fields = ['request', 'caretaker', 'agreed_price', 'tasks', 'start_date', 'end_date']

#     def validate(self, attrs):
#         request = attrs['request']
#         if hasattr(request, 'agreement'):
#             raise serializers.ValidationError("This vacancy already has an agreement.")
#         return attrs

# class AgreementActionSerializer(serializers.ModelSerializer):
#     """Careseeker approves / caretaker accepts agreement"""
#     action = serializers.ChoiceField(choices=['accept', 'reject'])

#     class Meta:
#         model = Agreement
#         fields = ['agreement_id', 'action']

from rest_framework import serializers
from .models import Agreement, AgreementTemplate


class AgreementTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgreementTemplate
        fields = "__all__"


class AgreementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Agreement
        fields = "__all__"
        read_only_fields = (
            "agreement_id",
            "caretaker_accepted",
            "agreement_status",
            "created_at",
        )
