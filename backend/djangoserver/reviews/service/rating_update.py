from django.contrib.auth import get_user_model
from django.contrib.auth.base_user import AbstractBaseUser
from django.db import transaction
from django.db.models import Avg, Count

from reviews.models import Review
from caretakers.models import UserProfile


@transaction.atomic
def update_user_rating(user: AbstractBaseUser) -> None:
    """
    Recalculate the visible rating for any user (caretaker / careseeker).
    """
    stats = Review.objects.filter(
        reviewee=user,
        is_visible=True,
    ).aggregate(
        avg_rating=Avg("rating"),
        rating_count=Count("id"),
    )

    profile, _ = UserProfile.objects.get_or_create(
        user=user,
        defaults={"hourly_rate": 0},
    )

    profile.avg_rating = stats["avg_rating"] or 0.0
    profile.rating_count = stats["rating_count"] or 0
    profile.save(update_fields=["avg_rating", "rating_count"])


def refresh_job_ratings(job) -> None:
    """Recompute ratings for everyone who received a review on a job."""
    User = get_user_model()
    reviewee_ids = (
        Review.objects.filter(job=job)
        .values_list("reviewee_id", flat=True)
        .distinct()
    )
    for user in User.objects.filter(id__in=reviewee_ids):
        update_user_rating(user)
