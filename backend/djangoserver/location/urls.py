
from django.urls import path
from .views import UpdateLocationView

urlpatterns = [
    path('set/', UpdateLocationView.as_view(), name='update-location'),
]
