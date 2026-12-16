# Database Overview

## Engine and configuration

Aashrya uses **PostgreSQL** through Django's ORM. Configuration is entirely environment-driven:

```python
DATABASE_URL = os.getenv("DATABASE_URL")
DATABASES = {
    'default': dj_database_url.parse(DATABASE_URL, conn_max_age=600, ssl_require=True)
}
```

Consequences:

- `DATABASE_URL` is mandatory; there is no SQLite fallback.
- SSL is always required (`ssl_require=True`).
- Connections are reused for up to 600 seconds (`conn_max_age=600`).
- No read replicas, connection pooler, schema search path, or test database settings are declared.
- `DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'`, but several models explicitly declare UUID-valued primary keys.
- `USE_TZ = True` and `TIME_ZONE = 'UTC'`.

No database dump, schema SQL file, fixture, seed script, or data migration is present. The schema described here is derived from Django models and migration files, not from a live database.

## Django apps and persistence status

| App | Models | Migrations | Exposed through API |
|---|---|---|---|
| `accounts` | `User`, `Availability`, `Location`, `CareRequest`, `AdminActionLog` | `0001_initial`, `0002_initial` | `User` via auth; other models have no views/endpoints |
| `caretakers` | `UserProfile` | `0001`–`0004` | Profile endpoints |
| `vacancy` | `Vacancy` | `0001_initial` | Vacancy endpoints |
| `applications` | `Application` | `0001_initial` | Application endpoints |
| `agreement` | `AgreementTemplate`, `Agreement` | `0001_initial` | Agreement endpoints |
| `documents` | `Document` | `0001_initial` | Document endpoints |
| `location` | `Location` | `0001_initial` | Location endpoint |
| `disputes` | `Dispute` | `0001_initial`, `0002_alter_dispute_options_dispute_category_and_more` | DRF API under `/api/disputes/` |
| `payments` | `EscrowTransaction`, `Payment` | `0001_initial` | None |
| `reviews` | `Review`, `Message` | `0001_initial` | None mounted; review URLs commented out, no message URLs |
| `notifications` | `Notification` | `0001_initial` | None |
| `search` | `Caretaker` | `0001_initial` | Search endpoint reads `UserProfile`, not `Caretaker` |
| `search.services` | None (`models.py` is empty) | None | Nested app; not in `INSTALLED_APPS` by that path |
| `services` | No source model files found | None | Listed in `INSTALLED_APPS` only |

## Table names

| Django model | Database table | Notes |
|---|---|---|
| `accounts.User` | `users` | Custom auth user |
| `accounts.Availability` | `availability` | Caretaker weekly availability |
| `accounts.Location` | `locations` | Legacy/unused location model |
| `accounts.CareRequest` | `care_requests` | No API; superseded in practice by `Vacancy` |
| `accounts.AdminActionLog` | `admin_action_logs` | No code writes to it |
| `caretakers.UserProfile` | `User_Profile` | Mixed-case table name; requires quoting in raw SQL |
| `location.Location` | `location_location` | Django default table name; used by location endpoint and profile FK |
| `vacancy.Vacancy` | `vacancy_vacancy` | Django default table name |
| `applications.Application` | `applications_application` | Django default table name |
| `agreement.AgreementTemplate` | `agreement_templates` | |
| `agreement.Agreement` | `agreements` | |
| `documents.Document` | `documents` | |
| `disputes.Dispute` | `disputes` | |
| `payments.EscrowTransaction` | `escrow_transactions` | |
| `payments.Payment` | `payments` | |
| `reviews.Review` | `reviews` | |
| `reviews.Message` | `messages` | |
| `notifications.Notification` | `notifications` | |
| `search.Caretaker` | `search_caretaker` | Parallel model to `UserProfile`; no endpoints use it |

## Critical schema observations

1. **Two `Location` models are not related.** `accounts.Location` has a UUID-like string primary key, decimal coordinates, `address` text, and `radius_km`, and is stored in `locations`. `location.Location` uses a default big-integer ID, float coordinates, a 255-character address, and a one-to-one user relation. The active location endpoint and `UserProfile.location` use `location.Location`; parts of `search.services.geo` and old comments reference `accounts.Location`.
2. **`UserProfile` is the de facto caretaker profile for every user.** It is not limited to caretakers by any constraint, and review rating updates call `get_or_create` for any reviewed user.
3. **No model has a database-level check that role-specific data matches `User.role`.**
4. **Agreement is tied to a `Vacancy`, not an `Application`.** There is no one-to-one or unique link between an accepted application and an agreement.
5. **Review links to `Vacancy` as its `job`.** Eligibility code nevertheless expects `application__vacancy` and `Agreement.status` / `completed_at`, which do not match the model schema.
6. **Most UUID identifiers are `CharField(default=uuid.uuid4)`**, not `UUIDField`, so the database stores string values. Only `Agreement.agreement_id` and `Document.document_id` are `UUIDField`.
7. **No app model is registered in Django admin.** Every `admin.py` contains only the import/comment placeholder. Django admin therefore exposes only its default group administration (the swapped custom user is not registered), not these domain models, unless registrations are added.
8. **No `Meta` permissions, custom managers beyond `UserManager`, or database triggers** are declared.

## Migration state

| App | Migration files | Summary |
|---|---|---|
| `accounts` | `0001_initial.py`, `0002_initial.py` | Creates `Availability`, `CareRequest`, `Location`, `User`, `AdminActionLog`; second migration adds user FKs, indexes, and availability uniqueness. Depends on `caretakers` and `location`. |
| `caretakers` | `0001_initial.py`, `0002_userprofile_location.py`, `0003_alter_userprofile_location.py`, `0004_alter_userprofile_location.py` | Creates `UserProfile`; location evolves from text to OneToOne to nullable ForeignKey to `location.Location` |
| `vacancy` | `0001_initial.py` | Creates `Vacancy` |
| `applications` | `0001_initial.py` | Creates `Application` |
| `agreement` | `0001_initial.py` | Creates `AgreementTemplate`, `Agreement` |
| `documents` | `0001_initial.py` | Creates `Document` with the per-user/type unique constraint |
| `location` | `0001_initial.py` | Creates `location.Location` |
| `disputes` | `0001_initial.py` | Creates `Dispute` |
| `payments` | `0001_initial.py` | Creates `EscrowTransaction`, `Payment` |
| `reviews` | `0001_initial.py` | Creates `Review`, `Message` with index and unique-together constraint |
| `notifications` | `0001_initial.py` | Creates `Notification` |
| `search` | `0001_initial.py` | Creates `search.Caretaker` |

Migration files are marked as generated by Django 6.0. The migrations appear consistent with the current model definitions on inspection, but `python manage.py makemigrations --check` and `migrate` were not run; runtime migration validity is **Needs Investigation**.

## Unused or disconnected persistence

| Model | Finding |
|---|---|
| `accounts.CareRequest` | No serializer, view, URL, or frontend caller. Careseeker request screens are placeholders. |
| `accounts.Availability` | Read by search filters through `UserProfile.availabilities`; there is no endpoint to create or update availability, but the reverse relation exists. |
| `accounts.AdminActionLog` | No code creates logs. |
| `payments.*` | Models only. |
| `notifications.Notification` | Model only. |
| `reviews.Message` | Model only; no messaging endpoints or UI. |
| `search.Caretaker` | Not referenced by the search view, which uses `UserProfile`. Its `__str__` accesses `self.user.username`, but `User` has no `username` field. |
