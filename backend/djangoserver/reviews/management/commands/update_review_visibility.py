from django.core.management.base import BaseCommand

from reviews.models import Review
from reviews.service.rating_update import refresh_job_ratings
from reviews.service.review_visibility import update_review_visibility
from vacancy.models import Vacancy


class Command(BaseCommand):
    help = "Activate delayed review visibility and refresh ratings for affected jobs."

    def handle(self, *args, **options):
        job_ids = list(
            Review.objects.filter(is_visible=False)
            .values_list("job_id", flat=True)
            .distinct()
        )

        for job in Vacancy.objects.filter(id__in=job_ids):
            update_review_visibility(job)
            refresh_job_ratings(job)

        self.stdout.write(
            self.style.SUCCESS(
                f"Processed review visibility for {len(job_ids)} job(s)."
            )
        )
