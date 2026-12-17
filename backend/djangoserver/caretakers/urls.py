from django.urls import path
from .views import ProfileUpdate, GetMyProfile, GetUserProfile, AdminGetAllUsersProfile,AdminGetSingleUserProfile, MyAvailabilityView, UpdateAvatarView

urlpatterns = [
    path("profile/update/", ProfileUpdate.as_view(), name="profile-update"),
    path("profile/avatar/", UpdateAvatarView.as_view(), name="profile-avatar"),
    path("profile/availability/", MyAvailabilityView.as_view(), name="profile-availability"),
    path("profile/me/", GetMyProfile.as_view()),
    path("profile/<int:user_id>/", GetUserProfile.as_view()),
    path("admin/users/profiles/", AdminGetAllUsersProfile.as_view(), name="view-all-profiles"),
    path("admin/users/profile/<int:user_id>/",AdminGetSingleUserProfile.as_view(),name="admin-user-profile"
    ),
]