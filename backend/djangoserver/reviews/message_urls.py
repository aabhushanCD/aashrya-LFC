from django.urls import path

from reviews.views import AgreementMessageListCreateView

urlpatterns = [
    path(
        "agreement/<uuid:agreement_id>/",
        AgreementMessageListCreateView.as_view(),
        name="agreement-messages",
    ),
]
