from django.urls import path
from .views import ProfileUpdate, GetMyProfile, GetUserProfile

urlpatterns = [
    path("profile/update/", ProfileUpdate.as_view(), name="profile-update"),
    path("profile/me/", GetMyProfile.as_view()),
    path("profile/<int:user_id>/", GetUserProfile.as_view()),
]