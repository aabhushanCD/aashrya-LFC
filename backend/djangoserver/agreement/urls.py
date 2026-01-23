from django.urls import path
from .views import GenerateAgreementView, AcceptAgreementView

urlpatterns = [
    path("generate/", GenerateAgreementView.as_view(), name="generate-agreement"),
    path("accept/<uuid:agreement_id>/", AcceptAgreementView.as_view(), name="accept-agreement"),
]
