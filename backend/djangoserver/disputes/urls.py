from django.urls import path
from .views import *

urlpatterns = [
    path('disputes/', list_disputes),
    path('disputes/create/', create_dispute),
    path('disputes/<str:dispute_id>/', dispute_detail),
    path('disputes/<str:dispute_id>/update/', update_dispute),
    path('disputes/<str:dispute_id>/delete/', delete_dispute),
    path('disputes/<str:dispute_id>/admin/', admin_update_dispute),
]
