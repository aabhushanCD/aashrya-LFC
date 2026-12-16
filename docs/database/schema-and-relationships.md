# Schema and Relationships

This reference reflects the current Django model definitions and migrations. Nullability and validation are noted where they affect API behavior. Unless stated otherwise, a field is required at the database/form level according to Django defaults.

## Entity-relationship overview

```mermaid
erDiagram
    USER ||--o| USERPROFILE : "has profile"
    USER ||--o{ VACANCY : "posts"
    USER ||--o{ APPLICATION : "submits"
    VACANCY ||--o{ APPLICATION : "receives"
    USER ||--o{ AGREEMENT : "creates as careseeker"
    USERPROFILE ||--o{ AGREEMENT : "participates as caretaker"
    VACANCY ||--o{ AGREEMENT : "is basis for"
    AGREEMENTTEMPLATE ||--o{ AGREEMENT : "templates"
    USER ||--o{ DOCUMENT : "uploads (related_name=user)"
    USER ||--o{ DOCUMENT : "reviews (reviewed_by)"
    AGREEMENT ||--o{ DISPUTE : "has"
    AGREEMENT ||--o| ESCROWTRANSACTION : "has escrow"
    ESCROWTRANSACTION ||--o{ PAYMENT : "has payments"
    USER ||--o{ REVIEW : "writes (reviewer)"
    USER ||--o{ REVIEW : "receives (reviewee)"
    VACANCY ||--o{ REVIEW : "job"
    USER ||--o{ MESSAGE : "sends/receives"
    USER ||--o{ NOTIFICATION : "receives"
    USERPROFILE ||--o{ AVAILABILITY : "available slots"
    LOCATION ||--o{ USERPROFILE : "profile location"
    USER ||--o| LOCATION : "one location"
    USER ||--o{ LEGACYLOCATION : "accounts.Location"
    USER ||--o{ CAREREQUEST : "requests"
    USER ||--o{ ADMINACTIONLOG : "admin actions"
    USER ||--o| SEARCHCARETAKER : "search profile"
```

`LOCATION` above is `location.Location`. `LEGACYLOCATION` is `accounts.Location` (`locations` table). They are unrelated.

## Accounts app

### `User` — table `users`

Inherits `AbstractBaseUser` and `PermissionsMixin`.

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `id` | `BigAutoField` | Primary key | Explicitly declared |
| `name` | `CharField(255)` | Required | |
| `email` | `EmailField(254)` | Unique, required | Normalized by manager |
| `phone` | `CharField(20)` | Unique, required | `USERNAME_FIELD`; login identifier |
| `status` | `CharField(20)` | Choices `active`, `inactive`, `suspended`, `pending`; default `pending` | Not consulted by login or permissions |
| `is_verified` | `BooleanField` | Default `False` | Not updated by document approval |
| `role` | `CharField` | Choices `caretaker`, `careseeker`, `admin`; default `careseeker` | No `max_length` in model or initial migration; accepted by Django 6 migration generator |
| `created_at` | `DateTimeField` | `auto_now_add` | |
| `is_staff` | `BooleanField` | Default `False` | Used by Django admin and dispute admin check |
| `is_active` | `BooleanField` | Default `True` | Standard Django auth backend checks this |
| `password` | `CharField(128)` | From `AbstractBaseUser` | Hashed via `set_password` |
| `last_login` | `DateTimeField` | Nullable, blank | From `AbstractBaseUser` |
| `is_superuser` | `BooleanField` | Default `False` | From `PermissionsMixin` |
| `groups`, `user_permissions` | M2M | From `PermissionsMixin` | |

Indexes: `email`, `phone`. `REQUIRED_FIELDS = ['email', 'name']`. Manager requires `phone`, `email`, and `name`; `password` may be `None` at manager level but registration requires it.

### `Availability` — table `availability`

| Field | Type | Constraints / defaults |
|---|---|---|
| `availability_id` | `CharField` | Primary key, default `uuid.uuid4`, not editable |
| `caretaker` | `ForeignKey(UserProfile)` | `CASCADE`, `related_name='availabilities'` |
| `day_of_week` | `CharField(20)` | Choices Monday–Sunday (lowercase values) |
| `start_time` | `TimeField` | Required |
| `end_time` | `TimeField` | Required |

Constraint: `unique_together = ('caretaker', 'day_of_week', 'start_time')`. No validation that `end_time` is after `start_time`.

### `Location` (accounts) — table `locations`

| Field | Type | Constraints / defaults |
|---|---|---|
| `location_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `user` | `ForeignKey(User)` | `CASCADE`, `related_name='locations'` |
| `latitude` | `DecimalField(9, 6)` | Required |
| `longitude` | `DecimalField(9, 6)` | Required |
| `address` | `TextField` | Required |
| `radius_km` | `DecimalField(5, 2)` | Required; `MinValueValidator(0)` |

No view writes this model. `UserLocationMiddleware` and `search.services.geo` reference it, but the middleware is disabled and the geo helper is unused.

### `CareRequest` — table `care_requests`

| Field | Type | Constraints / defaults |
|---|---|---|
| `request_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `vendor` | `ForeignKey(User)` | `CASCADE`, `related_name='care_requests'` |
| `care_type` | `CharField(50)` | Choices: `elder_care`, `child_care`, `disabled_care`, `pet_care`, `other` |
| `description` | `TextField` | Required |
| `start_date`, `end_date` | `DateTimeField` | Required |
| `status` | `CharField(20)` | Choices: `pending`, `accepted`, `rejected`, `completed`, `cancelled`; default `pending` |

Ordering: `-start_date`. No view, serializer, or route uses this model.

### `AdminActionLog` — table `admin_action_logs`

| Field | Type | Constraints / defaults |
|---|---|---|
| `log_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `admin` | `ForeignKey(User)` | `CASCADE`, `related_name='admin_actions'` |
| `action_type` | `CharField(50)` | Choices: `user_verify`, `user_suspend`, `dispute_resolve`, `payment_release`, `other` |
| `action_date` | `DateTimeField` | `auto_now_add` |
| `target_entity` | `CharField(255)` | Help text: ID of affected entity |

Ordering: `-action_date`. No code writes logs.

## Caretakers app

### `UserProfile` — table `User_Profile`

| Field | Type | Constraints / defaults | Notes |
|---|---|---|---|
| `id` | `BigAutoField` | Primary key | API code sometimes expects `caretaker_id`, which does not exist |
| `user` | `OneToOneField(User)` | `CASCADE`, `related_name='user_profile'` | One profile per user, regardless of role |
| `experience_years` | `IntegerField` | Default `0`; `MinValueValidator(0)` | |
| `certifications` | `TextField` | Nullable, blank; help text "Comma-separated list" | |
| `location` | `ForeignKey(location.Location)` | `SET_NULL`, nullable, blank, `related_name='profiles'` | Final state after migrations 0002–0004 |
| `bio` | `TextField` | Nullable, blank; `max_length=1000` | |
| `hourly_rate` | `DecimalField(10, 2)` | Required; `MinValueValidator(0)` | No default; `get_or_create(user=user)` in review rating code will fail if other required fields are not defaulted |
| `avg_rating` | `FloatField` | Default `0.0` | Updated by review service |
| `rating_count` | `PositiveIntegerField` | Default `0` | Updated by review service |
| `verification_status` | `CharField(20)` | Choices `pending`, `verified`, `rejected`; default `pending` | Not updated by document verification views |

Related names: `user.user_profile`, `location.profiles`, `userprofile.availabilities`, `agreements`, `reviews` (through review services where applicable).

## Location app

### `Location` — table `location_location` (default table name)

| Field | Type | Constraints / defaults |
|---|---|---|
| `id` | `BigAutoField` | Primary key |
| `user` | `OneToOneField(User)` | `CASCADE`; no explicit `related_name`, so reverse accessor is `user.location` |
| `latitude` | `FloatField` | Required |
| `longitude` | `FloatField` | Required |
| `address` | `CharField(255)` | Default `""` |

Written by `POST /api/location/set/`, which creates or updates the row for the authenticated user. Read by `UserProfile.location` and `search.views.CaretakerSearchView`. Profile views incorrectly access `.name` and decimal-style attributes on this model; it has only `id`, `user`, `latitude`, `longitude`, `address`.

## Vacancy and application apps

### `Vacancy` — table `vacancy_vacancy`

| Field | Type | Constraints / defaults |
|---|---|---|
| `id` | `BigAutoField` | Primary key |
| `title` | `CharField(200)` | Required |
| `description` | `TextField` | Required |
| `requirements` | `JSONField` | Default `list` |
| `location` | `CharField(100)` | Required; plain text, not related to Location models |
| `salary` | `IntegerField` | Required |
| `posted_by` | `ForeignKey(User)` | `CASCADE`, `related_name='vacancies'` |
| `created_at` | `DateTimeField` | `auto_now_add` |
| `status` | `CharField(50)` | Default `open`; free text, no choices |
| `work_type` | `CharField(50)` | Default `full-time`; free text, no choices |

### `Application` — table `applications_application`

| Field | Type | Constraints / defaults |
|---|---|---|
| `id` | `BigAutoField` | Primary key |
| `vacancy` | `ForeignKey(Vacancy)` | `CASCADE`, `related_name='applications'` |
| `caretaker` | `ForeignKey(User)` | `CASCADE`, `related_name='applications'` |
| `message` | `TextField` | Required at model level; serializer overrides to optional/blank |
| `status` | `CharField(20)` | Choices `pending`, `accepted`, `rejected`; default `pending` |
| `applied_at` | `DateTimeField` | `auto_now_add` |

No database uniqueness constraint exists for `(vacancy, caretaker)`; duplicate prevention is only an application-level check in `ApplyVacancyView`. The field named `caretaker` can reference any role.

## Agreement app

### `AgreementTemplate` — table `agreement_templates`

| Field | Type | Constraints / defaults |
|---|---|---|
| `template_id` | `UUIDField` | Primary key, default `uuid.uuid4`, not editable |
| `title` | `CharField(200)` | Required |
| `body` | `TextField` | Required; used with Python `str.format` by the generation view |
| `is_active` | `BooleanField` | Default `True` |
| `created_at` | `DateTimeField` | `auto_now_add` |

No API creates templates; they must be inserted externally for agreement generation to work.

### `Agreement` — table `agreements`

| Field | Type | Constraints / defaults |
|---|---|---|
| `agreement_id` | `UUIDField` | Primary key, default `uuid.uuid4` |
| `application` | `OneToOneField(Application)` | `SET_NULL`, nullable, `related_name='agreement'` |
| `vacancy` | `ForeignKey(Vacancy)` | `CASCADE` |
| `caretaker` | `ForeignKey(UserProfile)` | `CASCADE` |
| `careseeker` | `ForeignKey(User)` | `CASCADE`, `related_name='agreements_created'` |
| `template` | `ForeignKey(AgreementTemplate)` | `SET_NULL`, nullable |
| `final_text` | `TextField` | Required, generated from terms |
| `agreed_price` | `DecimalField(10, 2)` | Required |
| `start_date`, `end_date` | `DateField` | Nullable for legacy rows |
| `work_schedule` | `CharField(255)` | Blank allowed |
| `tasks`, `special_terms`, `termination_reason` | `TextField` | Blank allowed |
| `caretaker_accepted` | `BooleanField` | Default `False` |
| `agreement_status` | `CharField(30)` | Choices `pending`, `active`, `completion_requested`, `completed`, `terminated`; default `pending` |
| `accepted_at`, `completion_requested_at`, `completed_at`, `terminated_at` | `DateTimeField` | Nullable |
| `created_at` | `DateTimeField` | `auto_now_add` |

Ordering: `-created_at`. Migration `agreement/0002_alter_agreement_options_agreement_accepted_at_and_more.py` adds these fields and alters status/template options.

## Documents app

### `Document` — table `documents`

| Field | Type | Constraints / defaults |
|---|---|---|
| `document_id` | `UUIDField` | Primary key, default `uuid.uuid4` |
| `user` | `ForeignKey(User)` | `CASCADE`, `related_name='user'` (unusual reverse accessor) |
| `document_type` | `CharField(50)` | Choices `id_proof`, `address_proof`, `certificate`, `other` |
| `file_url` | `URLField(1000)` | Required; Cloudinary secure URL |
| `status` | `CharField(20)` | Choices `pending`, `approved`, `rejected`; default `pending` |
| `uploaded_at` | `DateTimeField` | `auto_now_add` |
| `reviewed_at` | `DateTimeField` | Nullable, blank |
| `reviewed_by` | `ForeignKey(User)` | `SET_NULL`, nullable, blank, `related_name='reviewed_documents'` |
| `rejection_reason` | `TextField` | Blank allowed |

Constraint: `UniqueConstraint(fields=['user', 'document_type'], name='unique_document_per_type')` — one document per user per type. Ordering: `-uploaded_at`.

The upload and re-upload catch `Exception` and return 500 if this uniqueness constraint is violated on first upload of an existing type. Verification updates only `status`; `reviewed_at`, `reviewed_by`, and `rejection_reason` remain unwritten by current views. `DocumentSerializer` is not used by the views and would fail to import fields that no longer exist on the model.

## Disputes app

### `Dispute` — table `disputes`

| Field | Type | Constraints / defaults |
|---|---|---|
| `dispute_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `agreement` | `ForeignKey(Agreement)` | `CASCADE`, `related_name='disputes'` |
| `opened_by` | `ForeignKey(User)` | `CASCADE`, nullable (existing rows), `related_name='disputes_opened'` |
| `category` | `CharField(30)` | Choices `payment`, `care_quality`, `safety`, `schedule`, `conduct`, `other`; default `other` |
| `priority` | `CharField(10)` | Choices `low`, `medium`, `high`; default `medium` |
| `issue_description` | `TextField` | Required |
| `status` | `CharField(20)` | Choices `open`, `under_review`, `resolved`, `closed`; default `open` |
| `resolution` | `TextField` | Nullable, blank |
| `resolved_by` | `ForeignKey(User)` | `SET_NULL`, nullable, `related_name='disputes_resolved'` |
| `resolved_at` | `DateTimeField` | Nullable |
| `created_at` | `DateTimeField` | `auto_now_add` |
| `updated_at` | `DateTimeField` | `auto_now` |

Ordering: `-created_at`. Active-duplicate prevention (one `open`/`under_review` dispute per agreement per reporter) is enforced in the API view. Migration `disputes/0002_alter_dispute_options_dispute_category_and_more.py` adds the new fields.

## Payments app

### `EscrowTransaction` — table `escrow_transactions`

| Field | Type | Constraints / defaults |
|---|---|---|
| `escrow_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `agreement` | `OneToOneField(Agreement)` | `CASCADE`, `related_name='escrow'` |
| `total_amount` | `DecimalField(10, 2)` | `MinValueValidator(0)` |
| `platform_fee` | `DecimalField(10, 2)` | `MinValueValidator(0)` |
| `escrow_status` | `CharField(20)` | Choices `held`, `released`, `refunded`, `disputed`; default `held` |

### `Payment` — table `payments`

| Field | Type | Constraints / defaults |
|---|---|---|
| `payment_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `escrow` | `ForeignKey(EscrowTransaction)` | `CASCADE`, `related_name='payments'` |
| `payment_method` | `CharField(50)` | Choices `credit_card`, `debit_card`, `upi`, `net_banking`, `wallet` |
| `paid_at` | `DateTimeField` | `auto_now_add` |
| `release_date` | `DateTimeField` | Nullable, blank |

Ordering: `-paid_at`. No payment provider integration or API exists.

## Reviews and messages

### `Review` — table `reviews`

| Field | Type | Constraints / defaults |
|---|---|---|
| `id` | `BigAutoField` | Primary key |
| `reviewer` | `ForeignKey(User)` | `CASCADE`, `related_name='given_reviews'`, nullable |
| `reviewee` | `ForeignKey(User)` | `CASCADE`, `related_name='received_reviews'`, nullable |
| `job` | `ForeignKey(Vacancy)` | `CASCADE`, `related_name='reviews'`, nullable |
| `is_visible` | `BooleanField` | Default `False` |
| `rating` | `PositiveSmallIntegerField` | Validators 1–5; required |
| `comment` | `TextField` | Nullable, blank, `max_length=2000` |
| `created_at` | `DateTimeField` | `auto_now_add` |

Constraints and indexes: `unique_together = ('reviewer', 'reviewee', 'job')`; index on `('job', 'is_visible')`; ordering `-created_at`. Because the unique fields are nullable, database uniqueness does not prevent multiple rows containing `NULL`.

### `Message` — table `messages`

| Field | Type | Constraints / defaults |
|---|---|---|
| `message_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `sender` | `ForeignKey(User)` | `CASCADE`, `related_name='sent_messages'` |
| `receiver` | `ForeignKey(User)` | `CASCADE`, `related_name='received_messages'` |
| `content` | `TextField` | Required |
| `sent_at` | `DateTimeField` | `auto_now_add` |

Ordering: `-sent_at`. No endpoints or UI.

## Notifications app

### `Notification` — table `notifications`

| Field | Type | Constraints / defaults |
|---|---|---|
| `notification_id` | `CharField` | Primary key, default `uuid.uuid4` |
| `user` | `ForeignKey(User)` | `CASCADE`, `related_name='notifications'` |
| `message` | `TextField` | Required |
| `is_read` | `BooleanField` | Default `False` |
| `created_at` | `DateTimeField` | `auto_now_add` |

Ordering: `-created_at`. No endpoints or UI.

## Search app

### `Caretaker` — table `search_caretaker`

| Field | Type | Constraints / defaults |
|---|---|---|
| `id` | `BigAutoField` | Primary key |
| `user` | `OneToOneField(User)` | `CASCADE` |
| `skills` | `CharField(255)` | Blank allowed |
| `rating` | `FloatField` | Default `0` |

This model duplicates part of `UserProfile` and is not used by the search endpoint. Its `__str__` returns `self.user.username`, but the custom user model has no `username` attribute.

## Unresolved schema questions

- **Migration execution:** Whether the migration set applies cleanly on a fresh PostgreSQL instance is **Needs Investigation**; it was not run.
- **Cloudinary storage setup:** `cloudinary_storage` is in `INSTALLED_APPS` without `CLOUDINARY_STORAGE` or `DEFAULT_FILE_STORAGE` settings. The Document model stores URLs only, so the app may not depend on the storage backend, but this is unverified.
- **Data integrity of nullable review keys:** Review behavior with missing `reviewer`, `reviewee`, or `job` is not defined in the code.
