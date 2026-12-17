from rest_framework import serializers

from .models import EscrowTransaction, Payment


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
