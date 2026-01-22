from django.contrib import admin
from django.urls import path, include
from .views import home  # import home view

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/vacancy/', include('vacancy.urls')),
    path('api/auth/', include('accounts.urls')),
    path('api/document/', include('documents.urls')),
    path('api/search/', include('search.urls')),
    path('api/location/', include('location.urls')),
    path('', home),
    path('api/search/', include('search.urls')),
    path('api/location/', include('location.urls')),
    path('api/reviews/', include('reviews.urls')),
]


