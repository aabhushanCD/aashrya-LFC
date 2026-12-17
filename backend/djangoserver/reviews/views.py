import json
import time

from django.conf import settings
from django.db import IntegrityError, transaction
from django.http import StreamingHttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agreement.models import Agreement
from reviews.constants import UPDATE_WINDOW
from reviews.models import Message, Review
from reviews.permission import IsReviewerPermission
from reviews.serializers import MessageSerializer, ReviewSerializer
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


class AgreementMessageListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_agreement_and_recipient(self, request, agreement_id):
        agreement = get_object_or_404(
            Agreement.objects.select_related(
                "vacancy",
                "careseeker",
                "caretaker__user",
            ),
            agreement_id=agreement_id,
        )
        participant_ids = {agreement.careseeker_id, agreement.caretaker.user_id}
        if request.user.id not in participant_ids:
            return agreement, None
        recipient = (
            agreement.caretaker.user
            if request.user.id == agreement.careseeker_id
            else agreement.careseeker
        )
        return agreement, recipient

    def get(self, request, agreement_id):
        agreement, recipient = self._get_agreement_and_recipient(request, agreement_id)
        if recipient is None:
            return Response(
                {"error": "You are not a participant in this agreement."},
                status=status.HTTP_403_FORBIDDEN,
            )

        Message.objects.filter(
            agreement=agreement,
            receiver=request.user,
            is_read=False,
        ).update(is_read=True)

        messages = (
            Message.objects.filter(
                agreement=agreement,
                sender__in=[request.user, recipient],
                receiver__in=[request.user, recipient],
            )
            .select_related("sender", "receiver")
            .order_by("sent_at")
        )
        return Response(
            MessageSerializer(messages, many=True).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request, agreement_id):
        agreement, recipient = self._get_agreement_and_recipient(request, agreement_id)
        if recipient is None:
            return Response(
                {"error": "You are not a participant in this agreement."},
                status=status.HTTP_403_FORBIDDEN,
            )

        content = (request.data.get("content") or "").strip()
        if not content:
            return Response(
                {"error": "Message content is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(content) > 4000:
            return Response(
                {"error": "Message is too long (4000 characters maximum)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        message = Message.objects.create(
            agreement=agreement,
            sender=request.user,
            receiver=recipient,
            content=content,
        )

        from notifications.services import notify

        notify(
            recipient,
            f'New message from {request.user.name} about "{agreement.vacancy.title}".',
        )

        return Response(
            MessageSerializer(message).data,
            status=status.HTTP_201_CREATED,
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


class AgreementMessageStreamView(APIView):
    """Server-Sent Events stream signaling new messages in an agreement thread."""

    permission_classes = [IsAuthenticated]

    def get(self, request, agreement_id):
        agreement = get_object_or_404(
            Agreement.objects.select_related("caretaker__user", "careseeker"),
            agreement_id=agreement_id,
        )
        participant_ids = {agreement.careseeker_id, agreement.caretaker.user_id}
        if request.user.id not in participant_ids:
            return Response(
                {"error": "You are not a participant in this agreement."},
                status=status.HTTP_403_FORBIDDEN,
            )

        max_seconds = float(getattr(settings, "SSE_MAX_DURATION_SECONDS", 55))
        interval = float(getattr(settings, "SSE_POLL_INTERVAL_SECONDS", 5))

        def event_stream():
            last_seen = None
            started = time.monotonic()
            while True:
                messages = Message.objects.filter(agreement=agreement)
                count = messages.count()
                latest = (
                    messages.order_by("-sent_at")
                    .values_list("message_id", "sent_at")
                    .first()
                )
                signature = (
                    count,
                    str(latest[0]) if latest else None,
                    latest[1].isoformat() if latest and latest[1] else None,
                )
                if signature != last_seen:
                    last_seen = signature
                    yield (
                        "event: update\ndata: "
                        + json.dumps(
                            {
                                "count": count,
                                "last_message_id": signature[1],
                            }
                        )
                        + "\n\n"
                    )
                if time.monotonic() - started >= max_seconds:
                    break
                yield ": heartbeat\n\n"
                time.sleep(interval)

        response = StreamingHttpResponse(
            event_stream(),
            content_type="text/event-stream",
        )
        response["Cache-Control"] = "no-cache"
        response["X-Accel-Buffering"] = "no"
        return response
