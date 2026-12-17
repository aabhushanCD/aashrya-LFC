from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agreement.models import Agreement
from .gateways import PaymentGatewayError, list_gateways
from .models import EscrowTransaction, Payment
from .serializers import EscrowTransactionSerializer, PaymentSerializer
from .services import (
    initiate_payment,
    refund_payment,
    release_payment,
    verify_payment,
)


def is_admin(user):
    return bool(
        user
        and user.is_authenticated
        and (getattr(user, "role", None) == "admin" or user.is_staff)
    )


def is_agreement_participant(user, agreement):
    return user.id in {agreement.careseeker_id, agreement.caretaker.user_id}


def payment_queryset():
    return Payment.objects.select_related(
        "escrow",
        "escrow__agreement",
        "escrow__agreement__vacancy",
        "escrow__agreement__careseeker",
        "escrow__agreement__caretaker__user",
    )


def can_view_payment(user, payment):
    if is_admin(user):
        return True
    return is_agreement_participant(user, payment.escrow.agreement)


class PaymentGatewayListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(list_gateways(), status=status.HTTP_200_OK)


class AgreementPaymentOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, agreement_id):
        agreement = get_object_or_404(
            Agreement.objects.select_related("caretaker__user", "careseeker", "vacancy"),
            agreement_id=agreement_id,
        )
        if not is_admin(request.user) and not is_agreement_participant(request.user, agreement):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        escrow = EscrowTransaction.objects.filter(agreement=agreement).first()
        payments = (
            payment_queryset().filter(escrow__agreement=agreement).order_by("-created_at")
            if escrow
            else Payment.objects.none()
        )
        return Response(
            {
                "escrow": EscrowTransactionSerializer(escrow).data if escrow else None,
                "payments": PaymentSerializer(payments, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class PaymentInitiateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        agreement_id = request.data.get("agreement_id")
        gateway_code = (request.data.get("gateway") or "").strip().lower()
        method = (request.data.get("method") or "").strip()
        return_url = (request.data.get("return_url") or "").strip()
        cancel_url = (request.data.get("cancel_url") or "").strip()

        if not all([agreement_id, gateway_code, method, return_url]):
            return Response(
                {
                    "error": "agreement_id, gateway, method, and return_url are required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not return_url.startswith(("http://", "https://")):
            return Response(
                {"error": "return_url must be an absolute http(s) URL."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        agreement = get_object_or_404(
            Agreement.objects.select_related("careseeker", "caretaker__user", "vacancy"),
            agreement_id=agreement_id,
        )

        try:
            payment, result = initiate_payment(
                agreement=agreement,
                user=request.user,
                gateway_code=gateway_code,
                method=method,
                return_url=return_url,
                cancel_url=cancel_url,
            )
        except PaymentGatewayError as exc:
            return Response({"error": str(exc)}, status=exc.status_code)

        return Response(
            {
                "payment": PaymentSerializer(payment).data,
                "redirect_url": result.redirect_url,
                "form_url": result.form_url,
                "form_fields": result.form_fields,
            },
            status=status.HTTP_201_CREATED,
        )


class PaymentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, payment_id):
        payment = get_object_or_404(payment_queryset(), payment_id=payment_id)
        if not can_view_payment(request.user, payment):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        return Response(PaymentSerializer(payment).data, status=status.HTTP_200_OK)


class PaymentVerifyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, payment_id):
        payment = get_object_or_404(payment_queryset(), payment_id=payment_id)
        if not can_view_payment(request.user, payment):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        data = request.data if request.data else request.query_params.dict()
        try:
            payment = verify_payment(payment=payment, data=data)
        except PaymentGatewayError as exc:
            return Response({"error": str(exc)}, status=exc.status_code)

        return Response(PaymentSerializer(payment).data, status=status.HTTP_200_OK)


class PaymentReleaseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, payment_id):
        payment = get_object_or_404(payment_queryset(), payment_id=payment_id)
        if not can_view_payment(request.user, payment):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        try:
            payment = release_payment(payment=payment, user=request.user)
        except PaymentGatewayError as exc:
            return Response({"error": str(exc)}, status=exc.status_code)

        return Response(
            {
                "message": "Payment released.",
                "payment": PaymentSerializer(payment).data,
                "escrow": EscrowTransactionSerializer(payment.escrow).data,
            },
            status=status.HTTP_200_OK,
        )


class PaymentRefundView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, payment_id):
        payment = get_object_or_404(payment_queryset(), payment_id=payment_id)
        if not is_admin(request.user):
            return Response(
                {"error": "Only admins can refund payments."},
                status=status.HTTP_403_FORBIDDEN,
            )

        reason = (request.data.get("reason") or "").strip()
        try:
            payment = refund_payment(payment=payment, user=request.user, reason=reason)
        except PaymentGatewayError as exc:
            return Response({"error": str(exc)}, status=exc.status_code)

        return Response(
            {
                "message": "Payment refunded.",
                "payment": PaymentSerializer(payment).data,
                "escrow": EscrowTransactionSerializer(payment.escrow).data,
            },
            status=status.HTTP_200_OK,
        )
