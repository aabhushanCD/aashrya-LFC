from django.urls import path
from .views import RegisterView, LoginView, LogoutView, AuthMeView, RefreshTokenView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('authme/', AuthMeView.as_view(), name='authme'),
    path('refresh/', RefreshTokenView.as_view(), name='token-refresh'),
]