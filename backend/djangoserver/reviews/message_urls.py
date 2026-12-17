from django.urls import path

from reviews.views import AgreementMessageListCreateView, AgreementMessageStreamView

urlpatterns = [
    path(
        "agreement/<uuid:agreement_id>/",
        AgreementMessageListCreateView.as_view(),
        name="agreement-messages",
    ),
    path(
        "agreement/<uuid:agreement_id>/stream/",
        AgreementMessageStreamView.as_view(),
        name="agreement-message-stream",
    ),
]
