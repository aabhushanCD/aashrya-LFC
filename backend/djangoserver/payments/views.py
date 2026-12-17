from django.db.models import Count, Prefetch, Q, Sum
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils.html import escape
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agreement.models import Agreement
from .gateways import PaymentGatewayError, list_gateways
from .models import EscrowTransaction, Payment, PayoutRequest
from .serializers import (
    EscrowTransactionSerializer,
    PaymentSerializer,
    PayoutRequestSerializer,
)
from .services import (
    caretaker_earnings,
    get_or_create_caretaker_profile,
    initiate_payment,
    process_payout,
    refund_payment,
    release_payment,
    request_payout,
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


class AdminPaymentOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not is_admin(request.user):
            return Response(
                {"error": "Admin access only."},
                status=status.HTTP_403_FORBIDDEN,
            )

        payment_counts = {
            row["status"]: row["count"]
            for row in Payment.objects.values("status").annotate(
                count=Count("payment_id")
            )
        }
        escrow_totals = {
            row["escrow_status"]: {
                "count": row["count"],
                "total": str(row["total"] or 0),
            }
            for row in EscrowTransaction.objects.values("escrow_status").annotate(
                count=Count("escrow_id"),
                total=Sum("total_amount"),
            )
        }
        summary = {
            "escrow_totals": escrow_totals,
            "payment_status_counts": {
                status_key: payment_counts.get(status_key, 0)
                for status_key in [
                    "initiated",
                    "pending",
                    "completed",
                    "failed",
                    "refunded",
                ]
            },
            "awaiting_funding_agreements": Agreement.objects.filter(
                agreement_status="awaiting_payment"
            ).count(),
            "active_agreements": Agreement.objects.filter(
                agreement_status="active"
            ).count(),
            "completed_agreements": Agreement.objects.filter(
                agreement_status="completed"
            ).count(),
        }

        escrows = (
            EscrowTransaction.objects.select_related(
                "agreement",
                "agreement__vacancy",
                "agreement__careseeker",
                "agreement__caretaker__user",
            )
            .prefetch_related(
                Prefetch(
                    "payments",
                    queryset=Payment.objects.select_related(
                        "escrow",
                        "escrow__agreement",
                    ).order_by("-created_at"),
                    to_attr="ordered_payments",
                )
            )
            .order_by("-agreement__created_at")
        )

        escrow_status = request.query_params.get("escrow_status")
        agreement_status = request.query_params.get("agreement_status")
        gateway = request.query_params.get("gateway")
        search = (request.query_params.get("search") or "").strip()

        if escrow_status:
            escrows = escrows.filter(escrow_status=escrow_status)
        if agreement_status:
            escrows = escrows.filter(agreement__agreement_status=agreement_status)
        if gateway:
            escrows = escrows.filter(payments__gateway=gateway).distinct()
        if search:
            escrows = escrows.filter(
                Q(agreement__vacancy__title__icontains=search)
                | Q(agreement__careseeker__name__icontains=search)
                | Q(agreement__caretaker__user__name__icontains=search)
            )

        rows = []
        for escrow in escrows:
            ordered_payments = getattr(escrow, "ordered_payments", [])
            latest_payment = ordered_payments[0] if ordered_payments else None
            rows.append(
                {
                    "escrow": EscrowTransactionSerializer(escrow).data,
                    "agreement_id": str(escrow.agreement_id),
                    "vacancy_title": escrow.agreement.vacancy.title,
                    "agreement_status": escrow.agreement.agreement_status,
                    "agreement_status_label": escrow.agreement.get_agreement_status_display(),
                    "careseeker_id": escrow.agreement.careseeker_id,
                    "careseeker_name": escrow.agreement.careseeker.name,
                    "caretaker_id": escrow.agreement.caretaker.user_id,
                    "caretaker_name": escrow.agreement.caretaker.user.name,
                    "agreement_created_at": escrow.agreement.created_at,
                    "latest_payment": (
                        PaymentSerializer(latest_payment).data
                        if latest_payment
                        else None
                    ),
                    "payments": PaymentSerializer(ordered_payments, many=True).data,
                }
            )

        return Response(
            {"summary": summary, "escrows": rows},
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


class SandboxCheckoutView(APIView):
    """Simple local checkout page used by the sandbox payment adapter."""

    authentication_classes = []
    permission_classes = []

    def get(self, request, payment_id):
        payment = get_object_or_404(
            Payment.objects.select_related("escrow__agreement__vacancy"),
            payment_id=payment_id,
            gateway="sandbox",
        )
        if payment.status != "pending":
            return HttpResponse(
                "This sandbox payment is no longer pending.",
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = payment.gateway_payload or {}
        return_url = str(payload.get("return_url") or "")
        cancel_url = str(payload.get("cancel_url") or return_url or "#")
        if not return_url:
            return HttpResponse(
                "Sandbox payment is missing a return URL.",
                status=status.HTTP_400_BAD_REQUEST,
            )

        def with_result(url, result):
            separator = "&" if "?" in url else "?"
            return f"{url}{separator}sandbox_result={result}"

        success_url = escape(with_result(return_url, "success"))
        failure_url = escape(with_result(return_url, "failure"))
        escape_cancel = escape(cancel_url)
        agreement = payment.escrow.agreement
        title = escape(agreement.vacancy.title)
        amount = escape(str(payment.amount))

        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sandbox payment</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a;
           display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; }}
    .card {{ background: white; border: 1px solid #e2e8f0; border-radius: 16px;
             max-width: 440px; width: calc(100% - 32px); padding: 28px; }}
    h1 {{ margin: 0 0 8px; font-size: 20px; }}
    p {{ color: #475569; font-size: 14px; line-height: 1.5; }}
    .amount {{ font-size: 26px; font-weight: 700; margin: 18px 0; color: #0f172a; }}
    a.button {{ display: block; text-align: center; padding: 11px 14px; border-radius: 10px;
                text-decoration: none; font-weight: 600; font-size: 14px; margin-top: 10px; }}
    .success {{ background: #059669; color: white; }}
    .failure {{ background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }}
    .cancel {{ color: #64748b; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>Sandbox payment</h1>
    <p>This is a local test checkout. No real money will be charged.</p>
    <p><strong>{title}</strong></p>
    <div class="amount">Rs. {amount}</div>
    <a class="button success" href="{success_url}">Simulate successful payment</a>
    <a class="button failure" href="{failure_url}">Simulate failed payment</a>
    <a class="button cancel" href="{escape_cancel}">Cancel and return</a>
  </div>
</body>
</html>"""
        return HttpResponse(html)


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


def _earning_payment_rows(payments):
    rows = []
    for payment in payments:
        row = PaymentSerializer(payment).data
        row["vacancy_title"] = payment.escrow.agreement.vacancy.title
        rows.append(row)
    return rows


class CaretakerEarningsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if getattr(request.user, "role", None) != "caretaker":
            return Response(
                {"error": "Only caretakers can view earnings."},
                status=status.HTTP_403_FORBIDDEN,
            )
        profile = get_or_create_caretaker_profile(request.user)
        summary = caretaker_earnings(profile)
        return Response(
            {
                "available_balance": str(summary["available_balance"]),
                "released_total": str(summary["released_total"]),
                "held_total": str(summary["held_total"]),
                "pending_total": str(summary["pending_total"]),
                "paid_total": str(summary["paid_total"]),
                "released_payments": _earning_payment_rows(summary["released_payments"]),
                "held_payments": _earning_payment_rows(summary["held_payments"]),
                "payouts": PayoutRequestSerializer(summary["payouts"], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class PayoutRequestCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            payout = request_payout(
                user=request.user,
                amount=request.data.get("amount"),
                method=request.data.get("method"),
                account_name=request.data.get("account_name"),
                account_number=request.data.get("account_number"),
            )
        except PaymentGatewayError as exc:
            return Response({"error": str(exc)}, status=exc.status_code)

        return Response(
            PayoutRequestSerializer(payout).data,
            status=status.HTTP_201_CREATED,
        )


class AdminPayoutListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not is_admin(request.user):
            return Response(
                {"error": "Admin access only."},
                status=status.HTTP_403_FORBIDDEN,
            )

        all_payouts = PayoutRequest.objects.select_related(
            "caretaker__user",
            "processed_by",
        )
        summary = {}
        for status_key in ["requested", "processing", "paid", "rejected"]:
            row = all_payouts.filter(status=status_key).aggregate(
                count=Count("payout_id"),
                total=Sum("amount"),
            )
            summary[status_key] = {
                "count": row["count"],
                "total": f"{row['total'] or 0:.2f}",
            }

        payouts = all_payouts
        status_filter = request.query_params.get("status")
        method_filter = request.query_params.get("method")
        search = (request.query_params.get("search") or "").strip()
        if status_filter:
            payouts = payouts.filter(status=status_filter)
        if method_filter:
            payouts = payouts.filter(method=method_filter)
        if search:
            payouts = payouts.filter(
                Q(caretaker__user__name__icontains=search)
                | Q(account_name__icontains=search)
                | Q(account_number__icontains=search)
            )

        return Response(
            {
                "summary": summary,
                "payouts": PayoutRequestSerializer(payouts, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminPayoutUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, payout_id):
        if not is_admin(request.user):
            return Response(
                {"error": "Admin access only."},
                status=status.HTTP_403_FORBIDDEN,
            )
        payout = get_object_or_404(
            PayoutRequest.objects.select_related("caretaker__user", "processed_by"),
            payout_id=payout_id,
        )
        try:
            payout = process_payout(
                payout=payout,
                admin_user=request.user,
                status=(request.data.get("status") or "").strip().lower(),
                note=request.data.get("note") or "",
                rejection_reason=request.data.get("rejection_reason") or "",
            )
        except PaymentGatewayError as exc:
            return Response({"error": str(exc)}, status=exc.status_code)

        return Response(
            PayoutRequestSerializer(payout).data,
            status=status.HTTP_200_OK,
        )
