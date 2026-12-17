# Background Jobs (Celery)

Celery is configured in `backend/djangoserver/djangoserver/celery.py` and autodiscovers tasks from installed apps.

## Broker / result backend

Environment variables (see `.env.example`):

- `CELERY_BROKER_URL` — defaults to `REDIS_URL` or `redis://localhost:6379/0`
- `CELERY_RESULT_BACKEND` — defaults to `REDIS_URL` or `redis://localhost:6379/1`
- `CELERY_TASK_ALWAYS_EAGER` — set `true` for local synchronous execution without a worker
- `REVIEW_VISIBILITY_INTERVAL_SECONDS` — beat interval for review visibility task (default `900` = 15 minutes)

Redis is required for worker/beat in normal mode (the `redis` Python package is already in `requirements.txt`).

## Running locally / production

```bash
# from backend/djangoserver
celery -A djangoserver worker -l info
celery -A djangoserver beat -l info
```

Run these as separate processes alongside the Django web server. In Docker/Render, add equivalent worker and beat services using the same environment as the backend.

## Scheduled tasks

- `reviews.tasks.update_review_visibility_task` (every `REVIEW_VISIBILITY_INTERVAL_SECONDS` via beat):
  - Activates delayed review visibility and refreshes caretaker/user ratings.
  - Same logic is available synchronously via `python manage.py update_review_visibility`.

## Notes

- Without running a Celery worker/beat, tasks still work when invoked directly (or via the management command), but scheduled tasks will not run automatically.
- `CELERY_TASK_ALWAYS_EAGER=true` runs `.delay()` calls synchronously in-process, useful for local development/tests without Redis.
