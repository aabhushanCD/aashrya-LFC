from django.urls import path

from .views import (
    AdminPaymentOverviewView,
    AdminPayoutListView,
    AdminPayoutUpdateView,
    AgreementPaymentOverviewView,
    CaretakerEarningsView,
    PaymentDetailView,
    PaymentGatewayListView,
    PaymentInitiateView,
    PaymentRefundView,
    PaymentReleaseView,
    PaymentVerifyView,
    PayoutRequestCreateView,
    SandboxCheckoutView,
)

urlpatterns = [
    path("gateways/", PaymentGatewayListView.as_view(), name="payment-gateways"),
    path("earnings/", CaretakerEarningsView.as_view(), name="caretaker-earnings"),
    path("payouts/", PayoutRequestCreateView.as_view(), name="payout-request-create"),
    path("admin/overview/", AdminPaymentOverviewView.as_view(), name="admin-payment-overview"),
    path("admin/payouts/", AdminPayoutListView.as_view(), name="admin-payout-list"),
    path(
        "admin/payouts/<str:payout_id>/",
        AdminPayoutUpdateView.as_view(),
        name="admin-payout-update",
    ),
    path("initiate/", PaymentInitiateView.as_view(), name="payment-initiate"),
    path(
        "sandbox/checkout/<str:payment_id>/",
        SandboxCheckoutView.as_view(),
        name="sandbox-checkout",
    ),
    path(
        "agreement/<uuid:agreement_id>/",
        AgreementPaymentOverviewView.as_view(),
        name="agreement-payments",
    ),
    path("<str:payment_id>/", PaymentDetailView.as_view(), name="payment-detail"),
    path("<str:payment_id>/verify/", PaymentVerifyView.as_view(), name="payment-verify"),
    path("<str:payment_id>/release/", PaymentReleaseView.as_view(), name="payment-release"),
    path("<str:payment_id>/refund/", PaymentRefundView.as_view(), name="payment-refund"),
]
