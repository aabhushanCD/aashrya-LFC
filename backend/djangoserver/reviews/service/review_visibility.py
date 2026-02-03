from django.utils import timezone
from django.db import transaction

from reviews.models import Review
from reviews.constants import REVIEW_VISIBILITY_DELAY


def should_be_visible(review) -> bool:
    """
    A single review becomes visible after REVIEW_VISIBILITY_DELAY
    from its creation time.
    """
    return timezone.now() >= review.created_at + REVIEW_VISIBILITY_DELAY


@transaction.atomic
def update_review_visibility(job):
    """
    Handle review visibility for a given job.

    Rules:
    1. If both parties have reviewed → visible immediately
    2. If only one review exists → visible after delay
    """

    reviews = Review.objects.filter(job=job)

    # Mutual reviews → instant visibility
    if reviews.count() == 2:
        reviews.update(is_visible=True)
        return

    # Single review → delayed visibility
    review = reviews.first()
    if not review or review.is_visible:
        return

    if should_be_visible(review):
        review.is_visible = True
        review.save(update_fields=["is_visible"])