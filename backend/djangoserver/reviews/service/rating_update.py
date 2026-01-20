from django.db import transaction
from django.db.models import Avg, Count
from django.contrib.auth.base_user import AbstractBaseUser

from reviews.models import Review
from caretakers.models import UserProfile


@transaction.atomic
def update_user_rating(user: AbstractBaseUser) -> None:
    """
    Recalculate rating for ANY user (caretaker / recruiter / admin)
    """

    stats = Review.objects.filter(
        reviewee=user
    ).aggregate(
        avg_rating=Avg("rating"),
        rating_count=Count("id")
    )

    profile, _ = UserProfile.objects.get_or_create(
        user=user
    )

    profile.avg_rating = stats["avg_rating"] or 0.0
    profile.rating_count = stats["rating_count"] or 0

    profile.save(update_fields=["avg_rating", "rating_count"])
