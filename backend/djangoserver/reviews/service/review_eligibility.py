from django.db.models import Q
from django.utils import timezone

from agreement.models import Agreement
from reviews.constants import REVIEW_WINDOW


def get_completed_agreement(reviewer, reviewee, job):
    """
    Return the completed agreement that connects reviewer and reviewee for the
    given vacancy, if one exists.
    """
    return (
        Agreement.objects.filter(
            agreement_status="completed",
            vacancy=job,
        )
        .filter(
            Q(caretaker__user=reviewer, careseeker=reviewee)
            | Q(caretaker__user=reviewee, careseeker=reviewer)
        )
        .first()
    )


def has_completed_job(reviewer, reviewee, job) -> bool:
    """Check whether reviewer and reviewee completed an agreement for this job."""
    return get_completed_agreement(reviewer, reviewee, job) is not None


def can_review_role(reviewer, reviewee) -> bool:
    """Return True when reviewer is allowed to review reviewee based on roles."""
    if reviewer.role == "careseeker" and reviewee.role == "caretaker":
        return True
    if reviewer.role == "caretaker" and reviewee.role == "careseeker":
        return True
    return False


def can_submit_review(agreement) -> bool:
    if not agreement.completed_at:
        return False
    return timezone.now() <= agreement.completed_at + REVIEW_WINDOW
