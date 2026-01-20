from django.shortcuts import render
from rest_framework import generics, permissions
from reviews.models import Review
from reviews.serializers import ReviewSerializer
from reviews.services.rating_update import update_user_rating


class IsReviewerPermission(permissions.BasePermission):
    """
    Only the reviewer can update/delete their review
    """

    def has_object_permission(self, request, view, obj):
        return obj.reviewer == request.user
    
class ReviewCreateAPIView(generics.CreateAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        review = serializer.save(reviewer=self.request.user)
        update_user_rating(review.reviewee)

class ReviewUpdateAPIView(generics.UpdateAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated, IsReviewerPermission]

    def perform_update(self, serializer):
        review = serializer.save()
        update_user_rating(review.reviewee)
        
class ReviewDeleteAPIView(generics.DestroyAPIView):
    queryset = Review.objects.all()
    permission_classes = [permissions.IsAuthenticated, IsReviewerPermission]

    def perform_destroy(self, instance):
        reviewee = instance.reviewee
        super().perform_destroy(instance)
        update_user_rating(reviewee)

class ReviewListAPIView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Review.objects.all()
    
    def get_queryset(self):
        user_id = self.kwargs["user_id"]
        return Review.objects.filter(reviewee_id=user_id)

class ReviewDetailAPIView(generics.RetrieveAPIView):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

