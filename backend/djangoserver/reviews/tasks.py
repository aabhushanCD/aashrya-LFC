from celery import shared_task

from reviews.models import Review
from reviews.service.rating_update import refresh_job_ratings
from reviews.service.review_visibility import update_review_visibility
from vacancy.models import Vacancy


@shared_task(name="reviews.tasks.update_review_visibility_task")
def update_review_visibility_task():
    """Activate delayed review visibility and refresh ratings for affected jobs."""
    job_ids = list(
        Review.objects.filter(is_visible=False)
        .values_list("job_id", flat=True)
        .distinct()
    )
    processed = 0
    for job in Vacancy.objects.filter(id__in=job_ids):
        update_review_visibility(job)
        refresh_job_ratings(job)
        processed += 1
    return processed
