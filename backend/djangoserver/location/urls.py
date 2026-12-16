from django.urls import path
from .views import ResolveLocationView, UpdateLocationView

urlpatterns = [
    path('set/', UpdateLocationView.as_view(), name='update-location'),
    path('resolve/', ResolveLocationView.as_view(), name='resolve-location'),
]
