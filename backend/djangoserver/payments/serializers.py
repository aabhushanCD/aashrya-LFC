from rest_framework import serializers

from .models import EscrowTransaction, Payment, PayoutRequest


class EscrowTransactionSerializer(serializers.ModelSerializer):
    agreement = serializers.UUIDField(source="agreement_id", read_only=True)

    class Meta:
        model = EscrowTransaction
        fields = [
            "escrow_id",
            "agreement",
            "total_amount",
            "platform_fee",
            "escrow_status",
        ]
        read_only_fields = fields


class PaymentSerializer(serializers.ModelSerializer):
    agreement_id = serializers.UUIDField(source="escrow.agreement_id", read_only=True)
    escrow = serializers.CharField(source="escrow_id", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "payment_id",
            "escrow",
            "agreement_id",
            "gateway",
            "payment_method",
            "amount",
            "status",
            "provider_payment_id",
            "provider_reference",
            "failure_reason",
            "paid_at",
            "release_date",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class PayoutRequestSerializer(serializers.ModelSerializer):
    caretaker_id = serializers.IntegerField(source="caretaker.user_id", read_only=True)
    caretaker_name = serializers.CharField(source="caretaker.user.name", read_only=True)
    method_label = serializers.CharField(source="get_method_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    processed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PayoutRequest
        fields = [
            "payout_id",
            "caretaker_id",
            "caretaker_name",
            "amount",
            "method",
            "method_label",
            "account_name",
            "account_number",
            "status",
            "status_label",
            "note",
            "rejection_reason",
            "requested_at",
            "processed_at",
            "processed_by_name",
        ]
        read_only_fields = fields

    def get_processed_by_name(self, obj):
        return obj.processed_by.name if obj.processed_by else None
