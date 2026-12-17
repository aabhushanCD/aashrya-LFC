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
    1. If both parties have reviewed -> visible immediately
    2. If only one review exists -> visible after delay
    """
    reviews = list(Review.objects.filter(job=job))

    if len(reviews) >= 2:
        Review.objects.filter(
            job=job,
            is_visible=False,
        ).update(is_visible=True)
        return

    review = reviews[0] if reviews else None
    if not review or review.is_visible:
        return

    if should_be_visible(review):
        review.is_visible = True
        review.save(update_fields=["is_visible"])
