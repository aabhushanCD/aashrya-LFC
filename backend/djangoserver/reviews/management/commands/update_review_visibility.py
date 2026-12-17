from django.core.management.base import BaseCommand

from reviews.tasks import update_review_visibility_task


class Command(BaseCommand):
    help = "Activate delayed review visibility and refresh ratings for affected jobs."

    def handle(self, *args, **options):
        processed = update_review_visibility_task()
        self.stdout.write(
            self.style.SUCCESS(
                f"Processed review visibility for {processed} job(s)."
            )
        )
