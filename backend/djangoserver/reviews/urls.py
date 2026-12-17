from django.urls import path

from .views import (
    ReviewCreateAPIView,
    ReviewDeleteAPIView,
    ReviewDetailAPIView,
    ReviewListAPIView,
    ReviewMineAPIView,
    ReviewUpdateAPIView,
    ReviewVisibilityUpdateAPIView,
)

urlpatterns = [
    path("", ReviewCreateAPIView.as_view(), name="review-create"),
    path("mine/", ReviewMineAPIView.as_view(), name="review-mine"),
    path("visibility/update/", ReviewVisibilityUpdateAPIView.as_view(), name="review-visibility-update"),
    path("user/<int:user_id>/", ReviewListAPIView.as_view(), name="review-list-by-user"),
    path("<int:pk>/", ReviewDetailAPIView.as_view(), name="review-detail"),
    path("<int:pk>/update/", ReviewUpdateAPIView.as_view(), name="review-update"),
    path("<int:pk>/delete/", ReviewDeleteAPIView.as_view(), name="review-delete"),
]
