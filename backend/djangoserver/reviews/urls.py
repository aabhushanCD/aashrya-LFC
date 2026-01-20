from django.urls import path 
from .views import ReviewCreateAPIView, ReviewUpdateAPIView, ReviewDeleteAPIView, ReviewListAPIView, ReviewDetailAPIView

urlpatterns = [
    path("reviews/", ReviewCreateAPIView.as_view(), name="review-create"),
    path("reviews/<int:pk>/update", ReviewUpdateAPIView.as_view(), name="review-update"),
    path("reviews/<int:pk>/delete/", ReviewDeleteAPIView.as_view(), name="review-delete"),
    path("reviews/user/<int:user_id>/", ReviewListAPIView.as_view(), name="review-list-by-user"),
    path("reviews/<int:pk>/", ReviewDetailAPIView.as_view(), name="review-detail"),
]