from django.contrib import admin
from django.urls import path, include
from rest_framework.decorators import api_view
from rest_framework.response import Response

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/vacancy/', include('vacancy.urls')),
    path('api/auth/', include('accounts.urls')),
    path('search/', include('search.urls')),
]
