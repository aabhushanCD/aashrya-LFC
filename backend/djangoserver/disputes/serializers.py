from rest_framework import serializers

from .models import Dispute


class DisputeSerializer(serializers.ModelSerializer):
    vacancy_id = serializers.IntegerField(source='agreement.vacancy_id', read_only=True)
    vacancy_title = serializers.CharField(source='agreement.vacancy.title', read_only=True)
    agreement_status = serializers.CharField(source='agreement.agreement_status', read_only=True)
    agreed_price = serializers.DecimalField(
        source='agreement.agreed_price',
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    caretaker_user_id = serializers.IntegerField(source='agreement.caretaker.user_id', read_only=True)
    caretaker_name = serializers.CharField(source='agreement.caretaker.user.name', read_only=True)
    careseeker_id = serializers.IntegerField(source='agreement.careseeker_id', read_only=True)
    careseeker_name = serializers.CharField(source='agreement.careseeker.name', read_only=True)
    opened_by_name = serializers.CharField(source='opened_by.name', read_only=True, default=None)
    resolved_by_name = serializers.CharField(source='resolved_by.name', read_only=True, default=None)
    category_label = serializers.CharField(source='get_category_display', read_only=True)
    priority_label = serializers.CharField(source='get_priority_display', read_only=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Dispute
        fields = [
            'dispute_id',
            'agreement',
            'agreement_status',
            'agreed_price',
            'vacancy_id',
            'vacancy_title',
            'caretaker_user_id',
            'caretaker_name',
            'careseeker_id',
            'careseeker_name',
            'opened_by',
            'opened_by_name',
            'category',
            'category_label',
            'priority',
            'priority_label',
            'issue_description',
            'status',
            'status_label',
            'resolution',
            'resolved_by',
            'resolved_by_name',
            'resolved_at',
            'created_at',
            'updated_at',
        ]


class DisputeCreateSerializer(serializers.ModelSerializer):
    agreement_id = serializers.UUIDField(write_only=True)
    issue_description = serializers.CharField(min_length=10, max_length=3000)

    class Meta:
        model = Dispute
        fields = ['agreement_id', 'category', 'priority', 'issue_description']

    def validate_issue_description(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError('Describe the issue in at least 10 characters.')
        return value


class DisputeUpdateSerializer(serializers.ModelSerializer):
    issue_description = serializers.CharField(min_length=10, max_length=3000)

    class Meta:
        model = Dispute
        fields = ['category', 'priority', 'issue_description']

    def validate_issue_description(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError('Describe the issue in at least 10 characters.')
        return value


class DisputeAdminUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=['under_review', 'resolved', 'closed'])
    resolution = serializers.CharField(required=False, allow_blank=True, max_length=3000)

    def validate(self, attrs):
        status_value = attrs['status']
        resolution = (attrs.get('resolution') or '').strip()
        attrs['resolution'] = resolution
        if status_value in {'resolved', 'closed'} and not resolution:
            raise serializers.ValidationError(
                {'resolution': 'A resolution note is required when resolving or closing a dispute.'}
            )
        return attrs
