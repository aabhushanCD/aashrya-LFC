from django.urls import path

from .views import (
    AcceptAgreementView,
    AgreementAcceptView,
    AgreementConfirmCompletionView,
    AgreementDetailView,
    AgreementListView,
    AgreementRequestCompletionView,
    AgreementTemplateDetailView,
    AgreementTemplateListCreateView,
    AgreementTerminateView,
    GenerateAgreementView,
)

urlpatterns = [
    path("", AgreementListView.as_view(), name="agreement-list"),
    path("generate/", GenerateAgreementView.as_view(), name="generate-agreement"),
    path("templates/", AgreementTemplateListCreateView.as_view(), name="agreement-template-list-create"),
    path("templates/<uuid:template_id>/", AgreementTemplateDetailView.as_view(), name="agreement-template-detail"),
    path("accept/<uuid:agreement_id>/", AcceptAgreementView.as_view(), name="accept-agreement-legacy"),
    path("<uuid:agreement_id>/", AgreementDetailView.as_view(), name="agreement-detail"),
    path("<uuid:agreement_id>/accept/", AgreementAcceptView.as_view(), name="agreement-accept"),
    path("<uuid:agreement_id>/request-completion/", AgreementRequestCompletionView.as_view(), name="agreement-request-completion"),
    path("<uuid:agreement_id>/confirm-completion/", AgreementConfirmCompletionView.as_view(), name="agreement-confirm-completion"),
    path("<uuid:agreement_id>/terminate/", AgreementTerminateView.as_view(), name="agreement-terminate"),
]
