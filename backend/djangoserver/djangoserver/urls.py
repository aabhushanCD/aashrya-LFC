from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from .views import healthz, home  # import home view

urlpatterns = [
    path('healthz/', healthz, name='healthz'),
    path('health/', healthz, name='health'),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/schema/swagger-ui/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/schema/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('admin/', admin.site.urls),
    path('api/vacancy/', include('vacancy.urls')),
    path('api/auth/', include('accounts.urls')),
    path('api/document/', include('documents.urls')),
    path('api/search/', include('search.urls')),
    path('api/location/', include('location.urls')),
    path('api/',include('caretakers.urls')),
    path('api/reviews/', include('reviews.urls')),
    path('api/messages/', include('reviews.message_urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/disputes/', include('disputes.urls')),
    path('', home),
    
    path('api/agreement/', include('agreement.urls')),
    
    
    # application in the post
    path('api/application/',include('applications.urls')),
]




