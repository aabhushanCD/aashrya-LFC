from django.urls import path

from .views import (
    DisputeAdminUpdateView,
    DisputeDetailView,
    DisputeListCreateView,
    DisputeWithdrawView,
)

urlpatterns = [
    path('', DisputeListCreateView.as_view(), name='dispute-list-create'),
    path('<str:dispute_id>/', DisputeDetailView.as_view(), name='dispute-detail'),
    path('<str:dispute_id>/withdraw/', DisputeWithdrawView.as_view(), name='dispute-withdraw'),
    path('<str:dispute_id>/admin/', DisputeAdminUpdateView.as_view(), name='dispute-admin-update'),
]
