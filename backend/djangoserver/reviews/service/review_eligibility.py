
from vacancy.models import Vacancy
from django.db.models import Q

from agreement.models import Agreement 
from django.utils import timezone
from reviews.constants import REVIEW_WINDOW

def get_completed_agreement(reviewer, reviewee, job):
    """
    Return completed agreement if reviewer & reviewee
    worked together on this job.
    """
    return Agreement.objects.filter(
        status="completed",
        application__vacancy=job
    ).filter(
        Q(caretaker=reviewer, careseeker=reviewee) |
        Q(caretaker=reviewee, careseeker=reviewer)
    ).first()

def has_completed_job(reviewer, reviewee, job) -> bool:
    """
    Check if reviewer and reviewee have worked together on the given job
    by verifying a completed agreement exists.

    Args:
        reviewer: User submitting the review
        reviewee: User being reviewed
        job: Vacancy instance

    Returns:
        True if a completed agreement exists between the two users for this job, else False
    """

    # Check if there exists an agreement for this job where the reviewer and reviewee participated
    return get_completed_agreement(reviewer, reviewee, job) is not None

def can_review_role(reviewer, reviewee) -> bool:
    """
    Returns True if reviewer is allowed to review reviewee based on roles.
    Assumes self-review is already blocked elsewhere.
    """
    if reviewer.role == "careseeker" and reviewee.role == "caretaker":
        return True
    elif reviewer.role == "caretaker" and reviewee.role == "careseeker":
        return True
    else:
        return False


def can_submit_review(agreement) -> bool:
    if not agreement.completed_at:
        return False
    return timezone.now() <= agreement.completed_at + REVIEW_WINDOW