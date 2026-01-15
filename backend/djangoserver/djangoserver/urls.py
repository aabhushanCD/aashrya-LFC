from django.contrib import admin
from django.urls import path, include



urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('vacancy.urls')),
    path('api/auth/', include('accounts.urls')),
    path('api/search/', include('search.urls')),
    path('api/location/', include('location.urls')),
]


