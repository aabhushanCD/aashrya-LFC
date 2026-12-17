from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from reviews.constants import UPDATE_WINDOW
from reviews.models import Review
from reviews.permission import IsReviewerPermission
from reviews.serializers import ReviewSerializer
from reviews.service.rating_update import refresh_job_ratings, update_user_rating
from reviews.service.review_eligibility import (
    can_review_role,
    can_submit_review,
    get_completed_agreement,
)
from reviews.service.review_visibility import update_review_visibility


def is_admin(user):
    return bool(
        user
        and user.is_authenticated
        and (getattr(user, "role", None) == "admin" or user.is_staff)
    )


class ReviewCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ReviewSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        reviewer = request.user
        reviewee = serializer.validated_data["reviewee"]
        job = serializer.validated_data["job"]

        if not can_review_role(reviewer, reviewee):
            raise PermissionDenied(
                "You are not allowed to review this user based on role."
            )

        agreement = get_completed_agreement(reviewer, reviewee, job)
        if not agreement:
            raise PermissionDenied(
                "You can only review users you have worked with."
            )

        if not can_submit_review(agreement):
            raise PermissionDenied(
                "Review period has expired (2 days)."
            )

        try:
            with transaction.atomic():
                review = serializer.save(reviewer=request.user)
                update_review_visibility(review.job)
                refresh_job_ratings(review.job)
        except IntegrityError:
            return Response(
                {"detail": "You have already reviewed this user."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        review.refresh_from_db()
        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_201_CREATED,
        )


class ReviewUpdateAPIView(APIView):
    permission_classes = [IsAuthenticated, IsReviewerPermission]

    def put(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        if not is_admin(request.user):
            if timezone.now() > review.created_at + UPDATE_WINDOW:
                raise PermissionDenied(
                    "Review can only be updated within 24 hours."
                )

        self.check_object_permissions(request, review)

        if "reviewee" in request.data or "job" in request.data:
            return Response(
                {"detail": "Reviewer, reviewee, and job cannot be changed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ReviewSerializer(
            review,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        review = serializer.save()

        update_review_visibility(review.job)
        refresh_job_ratings(review.job)
        review.refresh_from_db()

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_200_OK,
        )


class ReviewDeleteAPIView(APIView):
    permission_classes = [IsAuthenticated, IsReviewerPermission]

    def delete(self, request, pk):
        review = get_object_or_404(Review, pk=pk)

        self.check_object_permissions(request, review)

        job = review.job
        review.delete()
        refresh_job_ratings(job)

        return Response(
            {"detail": "Review deleted successfully."},
            status=status.HTTP_204_NO_CONTENT,
        )


class ReviewListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        reviews = Review.objects.filter(reviewee_id=user_id).select_related(
            "reviewer",
            "reviewee",
            "job",
        )
        if not is_admin(request.user):
            reviews = reviews.filter(is_visible=True)

        serializer = ReviewSerializer(reviews, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class ReviewMineAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        reviews = Review.objects.filter(reviewer=request.user).select_related(
            "reviewer",
            "reviewee",
            "job",
        )
        job_id = request.query_params.get("job")
        reviewee_id = request.query_params.get("reviewee")
        if job_id:
            reviews = reviews.filter(job_id=job_id)
        if reviewee_id:
            reviews = reviews.filter(reviewee_id=reviewee_id)

        return Response(
            ReviewSerializer(reviews, many=True).data,
            status=status.HTTP_200_OK,
        )


class ReviewDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        if not review.is_visible and not is_admin(request.user):
            if review.reviewer_id != request.user.id:
                raise PermissionDenied("This review is not visible yet.")

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_200_OK,
        )


class ReviewVisibilityUpdateAPIView(APIView):
    """
    Admin-only endpoint to update delayed review visibility.
    Useful for cron jobs.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not is_admin(request.user):
            raise PermissionDenied("Admin access only.")

        job_ids = (
            Review.objects.filter(is_visible=False)
            .values_list("job_id", flat=True)
            .distinct()
        )
        for job_id in job_ids:
            update_review_visibility(job_id)

        from vacancy.models import Vacancy

        for job in Vacancy.objects.filter(id__in=job_ids):
            refresh_job_ratings(job)

        return Response(
            {"detail": "Review visibility updated successfully."},
            status=status.HTTP_200_OK,
        )
