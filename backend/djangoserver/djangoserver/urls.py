from django.contrib import admin
from django.urls import path, include
from .views import home  # import home view



urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/vacancy/', include('vacancy.urls')),
    path('api/auth/', include('accounts.urls')),
    path('api/reviews/', include('reviews.urls')),
]


