from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.db import IntegrityError
from reviews.permission import IsReviewerPermission
from reviews.service.review_visibility import update_review_visibility

from rest_framework.permissions import IsAdminUser
from reviews.models import Review
from reviews.serializers import ReviewSerializer
from reviews.service.rating_update import update_user_rating
from django.shortcuts import get_object_or_404

from rest_framework.exceptions import PermissionDenied
from reviews.constants import UPDATE_WINDOW
from reviews.service.review_eligibility import get_completed_agreement, can_submit_review, can_review_role

class ReviewCreateAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ReviewSerializer(
            data=request.data,
            context={"request": request}
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )
        reviewer = request.user
        reviewee = serializer.validated_data["reviewee"]
        job = serializer.validated_data["job"]
        
        if not can_review_role(reviewer, reviewee):
            raise PermissionDenied(
                "You are not allowed to review this user based on role."
            )

        agreement = get_completed_agreement(
            reviewer,
            reviewee,
            job
        )

        if not agreement:
            raise PermissionDenied(
                "You can only review users you have worked with."
            )
            
        if not can_submit_review(agreement):
            raise PermissionDenied(
                "Review period has expired (2 days)."
            )
            
        try:
            review = serializer.save(reviewer=request.user)
        except IntegrityError:
            return Response(
                {"detail": "You have already reviewed this user."},
                status=status.HTTP_400_BAD_REQUEST
            )
        update_review_visibility(review.job)
        
        update_user_rating(review.reviewee)

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_201_CREATED
        )

class ReviewUpdateAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsReviewerPermission]

    def put(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        if request.user.role != "admin":
            from django.utils import timezone
            from datetime import timedelta

            if timezone.now() > review.created_at + UPDATE_WINDOW:
                raise PermissionDenied(
                    "Review can only be updated within 24 hours."
                )


        self.check_object_permissions(request, review)

        serializer = ReviewSerializer(
            review,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        review = serializer.save()
        update_user_rating(review.reviewee)

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_200_OK
        )

class ReviewDeleteAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsReviewerPermission]

    def delete(self, request, pk):
        review = get_object_or_404(Review, pk=pk)

        self.check_object_permissions(request, review)

        reviewee = review.reviewee
        review.delete()

        update_user_rating(reviewee)

        return Response(
            {"detail": "Review deleted successfully."},
            status=status.HTTP_204_NO_CONTENT
        )

class ReviewListAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, user_id):
        if request.user.role == "admin":
            reviews = Review.objects.filter(reviewee_id=user_id)
        else:
            reviews = Review.objects.filter(
                reviewee_id=user_id,
                is_visible=True
            )


        serializer = ReviewSerializer(reviews, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

class ReviewDetailAPIView(APIView):
        permission_classes = [permissions.IsAuthenticated]

        def get(self, request, pk):
            review = get_object_or_404(Review, pk=pk)
            if (
                not review.is_visible and
                request.user.role != "admin"
            ):
                raise PermissionDenied(
                    "This review is not visible yet."
                )


            serializer = ReviewSerializer(review)

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

class ReviewVisibilityUpdateAPIView(APIView):
    """
    Admin-only endpoint to update delayed review visibility.
    Useful for cron jobs.
    """
    permission_classes = [IsAdminUser]

    def post(self, request):
        job_ids = (
            Review.objects
            .filter(is_visible=False)
            .values_list("job_id", flat=True)
            .distinct()
        )

        for job_id in job_ids:
            update_review_visibility(job_id)

        return Response(
            {"detail": "Review visibility updated successfully."},
            status=status.HTTP_200_OK
        )


