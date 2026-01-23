# from django.urls import path
# from .views import ApplyAgreementView, AgreementActionView

# urlpatterns = [
#     path('apply/<int:vacancy_id>/', ApplyAgreementView.as_view(), name='apply-agreement'),
#     path('action/<int:agreement_id>/', AgreementActionView.as_view(), name='agreement-action'),
# ]

from django.urls import path
from .views import GenerateAgreementView, AcceptAgreementView

urlpatterns = [
    path("generate/", GenerateAgreementView.as_view(), name="generate-agreement"),
    path("accept/<uuid:agreement_id>/", AcceptAgreementView.as_view(), name="accept-agreement"),
]
