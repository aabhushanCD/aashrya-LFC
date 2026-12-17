from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from disputes.serializers import DisputeSerializer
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


class AgreementListSerializer(serializers.ModelSerializer):
    vacancy_id = serializers.IntegerField(source="vacancy.id", read_only=True)
    vacancy_title = serializers.CharField(source="vacancy.title", read_only=True)
    vacancy_location = serializers.CharField(source="vacancy.location", read_only=True)
    caretaker_user_id = serializers.IntegerField(source="caretaker.user.id", read_only=True)
    caretaker_name = serializers.CharField(source="caretaker.user.name", read_only=True)
    careseeker_name = serializers.CharField(source="careseeker.name", read_only=True)
    status_label = serializers.CharField(source="get_agreement_status_display", read_only=True)
    open_disputes = serializers.SerializerMethodField()

    class Meta:
        model = Agreement
        fields = [
            "agreement_id",
            "application",
            "vacancy_id",
            "vacancy_title",
            "vacancy_location",
            "caretaker_user_id",
            "caretaker_name",
            "careseeker",
            "careseeker_name",
            "agreed_price",
            "start_date",
            "end_date",
            "work_schedule",
            "caretaker_accepted",
            "agreement_status",
            "status_label",
            "open_disputes",
            "created_at",
        ]

    @extend_schema_field(OpenApiTypes.INT)
    def get_open_disputes(self, obj):
        return obj.disputes.filter(status__in=["open", "under_review"]).count()


class AgreementDetailSerializer(AgreementListSerializer):
    disputes = serializers.SerializerMethodField()

    class Meta(AgreementListSerializer.Meta):
        fields = AgreementListSerializer.Meta.fields + [
            "template",
            "final_text",
            "tasks",
            "special_terms",
            "accepted_at",
            "completion_requested_at",
            "completed_at",
            "terminated_at",
            "termination_reason",
            "disputes",
        ]

    @extend_schema_field(DisputeSerializer(many=True))
    def get_disputes(self, obj):
        return DisputeSerializer(obj.disputes.all(), many=True).data


class TerminationSerializer(serializers.Serializer):
    reason = serializers.CharField(min_length=5, max_length=2000)

    def validate_reason(self, value):
        return value.strip()
